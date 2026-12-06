import { Router } from 'express';
import { prisma } from '../config/prisma';
import { AuthenticatedRequest, optionalAuth, requireAuth } from '../middleware/auth';
import { AppError, asyncHandler } from '../utils/errors';
import { awardXP, evaluateAchievements, getTodayKey, getWeekKey } from '../services/xp.service';

const router = Router();

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const todayKey = getTodayKey();
    const weekKey = getWeekKey();

    const [quests, achievements, userQuests, userAchievements] = await Promise.all([
      prisma.quest.findMany({ where: { isActive: true }, orderBy: [{ frequency: 'asc' }, { xpReward: 'asc' }] }),
      prisma.achievement.findMany({ orderBy: { xpBonus: 'asc' } }),
      req.user
        ? prisma.userQuest.findMany({
            where: { userId: req.user.userId, periodKey: { in: [todayKey, weekKey] } },
          })
        : Promise.resolve([]),
      req.user
        ? prisma.userAchievement.findMany({ where: { userId: req.user.userId } })
        : Promise.resolve([]),
    ]);

    const uqMap = new Map(userQuests.map((uq) => [uq.questId, uq]));
    const uaMap = new Map(userAchievements.map((ua) => [ua.achievementId, ua]));

    res.json({
      quests: quests.map((q) => {
        const uq = uqMap.get(q.id);
        return {
          ...q,
          progress: uq?.progress ?? 0,
          completed: uq?.completed ?? false,
          claimed: uq?.claimed ?? false,
        };
      }),
      achievements: achievements.map((a) => {
        const ua = uaMap.get(a.id);
        return {
          ...a,
          unlocked: Boolean(ua),
          unlockedAt: ua?.unlockedAt ?? null,
        };
      }),
    });
  })
);

router.post(
  '/:questId/claim',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const questId = String(req.params.questId);
    const userId = req.user!.userId;

    const quest = await prisma.quest.findUnique({ where: { id: questId } });
    if (!quest) throw new AppError('Quest not found', 404, 'NOT_FOUND');

    const periodKey = quest.frequency === 'DAILY' ? getTodayKey() : getWeekKey();

    const result = await prisma.$transaction(async (tx) => {
      const uq = await tx.userQuest.findUnique({
        where: { userId_questId_periodKey: { userId, questId, periodKey } },
      });

      if (!uq || !uq.completed) {
        throw new AppError('Quest objectives are not yet complete', 400, 'QUEST_INCOMPLETE');
      }
      if (uq.claimed) {
        throw new AppError('Quest reward already claimed for this period', 409, 'ALREADY_CLAIMED');
      }

      await tx.userQuest.update({
        where: { id: uq.id },
        data: { claimed: true, claimedAt: new Date() },
      });

      const xpRes = await awardXP(tx, {
        userId,
        amount: quest.xpReward,
        sourceType: 'QUEST_CLAIM',
        sourceId: `${quest.id}_${periodKey}`,
        description: `Completed ${quest.frequency} Quest: ${quest.title}`,
        preventDuplicate: true,
      });

      return { xpAwarded: xpRes.awarded, leveledUp: xpRes.leveledUp };
    });

    await evaluateAchievements(userId);
    res.json(result);
  })
);

export default router;
