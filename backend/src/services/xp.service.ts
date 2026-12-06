import { Prisma, QuestCategory } from '@prisma/client';
import { prisma } from '../config/prisma';
import { calculateLevelInfo, calculateRank } from '../utils/ranks';

export function getTodayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function getWeekKey(date = new Date()): string {
  const temp = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((temp.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

interface AwardXPParams {
  userId: string;
  amount: number;
  sourceType: string;
  sourceId?: string;
  description: string;
  preventDuplicate?: boolean;
  incrementProblemsSolved?: boolean;
  incrementEditorialCount?: boolean;
  contestPointsDelta?: number;
}

/**
 * Atomically grants XP, updates level/rank/streaks/daily heatmap,
 * logs an XPTransaction, and notifies on level-ups.
 */
export async function awardXP(
  tx: Prisma.TransactionClient,
  params: AwardXPParams
): Promise<{ awarded: number; leveledUp: boolean; newLevel: number }> {
  const {
    userId,
    amount,
    sourceType,
    sourceId,
    description,
    preventDuplicate = false,
    incrementProblemsSolved = false,
    incrementEditorialCount = false,
    contestPointsDelta = 0,
  } = params;

  if (preventDuplicate && sourceId) {
    const existing = await tx.xPTransaction.findFirst({
      where: { userId, sourceType, sourceId },
    });
    if (existing) {
      const profile = await tx.userProfile.findUnique({ where: { userId } });
      return { awarded: 0, leveledUp: false, newLevel: profile?.level ?? 1 };
    }
  }

  const profile = await tx.userProfile.findUnique({ where: { userId } });
  if (!profile) {
    return { awarded: 0, leveledUp: false, newLevel: 1 };
  }

  const todayKey = getTodayKey();
  const yesterday = new Date();
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const yesterdayKey = getTodayKey(yesterday);

  const lastActiveKey = profile.lastActiveDate ? getTodayKey(profile.lastActiveDate) : null;
  let newStreak = profile.currentStreak;
  if (lastActiveKey === todayKey) {
    newStreak = Math.max(1, profile.currentStreak);
  } else if (lastActiveKey === yesterdayKey) {
    newStreak = profile.currentStreak + 1;
  } else {
    newStreak = 1;
  }
  const newMaxStreak = Math.max(profile.maxStreak, newStreak);

  const newTotalXp = profile.xp + amount;
  const levelInfo = calculateLevelInfo(newTotalXp);
  const newRank = calculateRank(newTotalXp);
  const leveledUp = levelInfo.level > profile.level;

  await tx.userProfile.update({
    where: { userId },
    data: {
      xp: newTotalXp,
      weeklyXp: { increment: amount },
      monthlyXp: { increment: amount },
      level: levelInfo.level,
      rank: newRank,
      currentStreak: newStreak,
      maxStreak: newMaxStreak,
      lastActiveDate: new Date(),
      problemsSolved: incrementProblemsSolved ? { increment: 1 } : undefined,
      editorialCount: incrementEditorialCount ? { increment: 1 } : undefined,
      contestPoints: contestPointsDelta ? { increment: contestPointsDelta } : undefined,
    },
  });

  await tx.xPTransaction.create({
    data: {
      userId,
      amount,
      sourceType,
      sourceId: sourceId ?? null,
      description,
    },
  });

  await tx.dailyActivity.upsert({
    where: { userId_dateKey: { userId, dateKey: todayKey } },
    create: {
      userId,
      dateKey: todayKey,
      xpEarned: amount,
      problemsCount: incrementProblemsSolved ? 1 : 0,
      actionsCount: 1,
    },
    update: {
      xpEarned: { increment: amount },
      problemsCount: incrementProblemsSolved ? { increment: 1 } : undefined,
      actionsCount: { increment: 1 },
    },
  });

  if (leveledUp) {
    await tx.notification.create({
      data: {
        userId,
        type: 'LEVEL_UP',
        title: `Level ${levelInfo.level} Reached!`,
        message: `You ascended to Level ${levelInfo.level} (${newRank}) with ${newTotalXp.toLocaleString()} total XP.`,
        link: '/dashboard',
      },
    });
  }

  return { awarded: amount, leveledUp, newLevel: levelInfo.level };
}

export async function advanceQuests(
  tx: Prisma.TransactionClient,
  userId: string,
  category: QuestCategory,
  delta = 1
) {
  const quests = await tx.quest.findMany({
    where: { isActive: true, category },
  });

  const todayKey = getTodayKey();
  const weekKey = getWeekKey();

  for (const quest of quests) {
    const periodKey = quest.frequency === 'DAILY' ? todayKey : weekKey;
    const existing = await tx.userQuest.findUnique({
      where: {
        userId_questId_periodKey: { userId, questId: quest.id, periodKey },
      },
    });

    if (existing?.completed) continue;

    const nextProgress = Math.min(quest.targetCount, (existing?.progress ?? 0) + delta);
    const isNowComplete = nextProgress >= quest.targetCount;

    await tx.userQuest.upsert({
      where: {
        userId_questId_periodKey: { userId, questId: quest.id, periodKey },
      },
      create: {
        userId,
        questId: quest.id,
        periodKey,
        progress: nextProgress,
        completed: isNowComplete,
        completedAt: isNowComplete ? new Date() : null,
      },
      update: {
        progress: nextProgress,
        completed: isNowComplete,
        completedAt: isNowComplete ? new Date() : null,
      },
    });
  }
}

export async function evaluateAchievements(userId: string) {
  const profile = await prisma.userProfile.findUnique({ where: { userId } });
  if (!profile) return [];

  const [achievements, unlocked, completedTopicsCount] = await Promise.all([
    prisma.achievement.findMany(),
    prisma.userAchievement.findMany({
      where: { userId },
      select: { achievementId: true },
    }),
    prisma.userProgress.count({ where: { userId, completed: true } }),
  ]);

  const unlockedSet = new Set(unlocked.map((u) => u.achievementId));
  const newlyUnlocked: string[] = [];

  for (const ach of achievements) {
    if (unlockedSet.has(ach.id)) continue;
    const criteria = ach.criteria as { type?: string; threshold?: number };
    const threshold = criteria.threshold ?? 1;
    let qualifies = false;

    switch (criteria.type) {
      case 'PROBLEMS_SOLVED':
        qualifies = profile.problemsSolved >= threshold;
        break;
      case 'XP_TOTAL':
        qualifies = profile.xp >= threshold;
        break;
      case 'STREAK':
        qualifies = profile.maxStreak >= threshold;
        break;
      case 'TOPICS_COMPLETED':
        qualifies = completedTopicsCount >= threshold;
        break;
      case 'EDITORIALS_PUBLISHED':
        qualifies = profile.editorialCount >= threshold;
        break;
      case 'CONTESTS_JOINED':
        qualifies = profile.contestsParticipated >= threshold;
        break;
      default:
        qualifies = false;
    }

    if (qualifies) {
      await prisma.$transaction(async (tx) => {
        const exists = await tx.userAchievement.findUnique({
          where: { userId_achievementId: { userId, achievementId: ach.id } },
        });
        if (exists) return;

        await tx.userAchievement.create({
          data: { userId, achievementId: ach.id },
        });

        await awardXP(tx, {
          userId,
          amount: ach.xpBonus,
          sourceType: 'ACHIEVEMENT',
          sourceId: ach.id,
          description: `Unlocked achievement: ${ach.title}`,
          preventDuplicate: true,
        });

        await tx.notification.create({
          data: {
            userId,
            type: 'ACHIEVEMENT',
            title: `Badge Unlocked: ${ach.title}`,
            message: `${ach.description} (+${ach.xpBonus} XP)`,
            link: '/quests',
          },
        });
      });
      newlyUnlocked.push(ach.title);
    }
  }

  return newlyUnlocked;
}
