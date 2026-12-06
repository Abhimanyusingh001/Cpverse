import { Router } from 'express';
import { prisma } from '../config/prisma';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/errors';
import { calculateLevelInfo } from '../utils/ranks';
import { getTodayKey, getWeekKey } from '../services/xp.service';

const router = Router();

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const userId = req.user!.userId;
    const todayKey = getTodayKey();
    const weekKey = getWeekKey();

    const [
      user,
      allQuests,
      userQuests,
      recentSubmissions,
      solvedProblemIdsRows,
      allProblems,
      upcomingContests,
      topLeaderboard,
      recentPosts,
      achievements,
      topics,
      topicProgress,
      recentActivity,
    ] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        include: { profile: true },
      }),
      prisma.quest.findMany({ where: { isActive: true }, orderBy: { frequency: 'asc' } }),
      prisma.userQuest.findMany({
        where: { userId, periodKey: { in: [todayKey, weekKey] } },
      }),
      prisma.submission.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 6,
        include: {
          problem: { select: { slug: true, title: true, difficulty: true, platform: true } },
        },
      }),
      prisma.submission.findMany({
        where: { userId, verdict: 'ACCEPTED' },
        distinct: ['problemId'],
        select: { problemId: true },
      }),
      prisma.problem.findMany({
        orderBy: { xpReward: 'asc' },
        take: 16,
        select: {
          id: true,
          slug: true,
          title: true,
          platform: true,
          difficulty: true,
          rating: true,
          xpReward: true,
          tags: true,
          isOwned: true,
        },
      }),
      prisma.contest.findMany({
        where: { isPublished: true, status: { in: ['UPCOMING', 'LIVE'] } },
        orderBy: { startTime: 'asc' },
        take: 4,
        include: { _count: { select: { problems: true, participants: true } } },
      }),
      prisma.userProfile.findMany({
        orderBy: { xp: 'desc' },
        take: 5,
        include: { user: { select: { username: true } } },
      }),
      prisma.solutionPost.findMany({
        orderBy: { createdAt: 'desc' },
        take: 4,
        include: { author: { select: { username: true } } },
      }),
      prisma.userAchievement.findMany({
        where: { userId },
        include: { achievement: true },
        orderBy: { unlockedAt: 'desc' },
        take: 6,
      }),
      prisma.topic.findMany({ select: { id: true, category: true } }),
      prisma.userProgress.findMany({ where: { userId, completed: true } }),
      prisma.dailyActivity.findMany({
        where: { userId },
        orderBy: { dateKey: 'desc' },
        take: 7,
      }),
    ]);

    const solvedSet = new Set(solvedProblemIdsRows.map((r) => r.problemId));
    const recommendedProblems = allProblems.filter((p) => !solvedSet.has(p.id)).slice(0, 5);

    const questProgressMap = new Map(userQuests.map((uq) => [uq.questId, uq]));
    const quests = allQuests.map((q) => {
      const uq = questProgressMap.get(q.id);
      return {
        id: q.id,
        code: q.code,
        title: q.title,
        description: q.description,
        frequency: q.frequency,
        targetCount: q.targetCount,
        xpReward: q.xpReward,
        progress: uq?.progress ?? 0,
        completed: uq?.completed ?? false,
        claimed: uq?.claimed ?? false,
      };
    });

    // Weekly 7-day chart array
    const activityMap = new Map(recentActivity.map((a) => [a.dateKey, a]));
    const weeklyProgress = Array.from({ length: 7 }, (_, idx) => {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() - (6 - idx));
      const key = getTodayKey(d);
      const item = activityMap.get(key);
      return {
        date: key.slice(5),
        xp: item?.xpEarned ?? 0,
        problems: item?.problemsCount ?? 0,
      };
    });

    const completedIds = new Set(topicProgress.map((p) => p.topicId));
    const catTotals: Record<string, { category: string; completed: number; total: number }> = {};
    for (const t of topics) {
      if (!catTotals[t.category]) catTotals[t.category] = { category: t.category, completed: 0, total: 0 };
      catTotals[t.category].total += 1;
      if (completedIds.has(t.id)) catTotals[t.category].completed += 1;
    }

    const topicMastery = Object.values(catTotals).map((c) => ({
      ...c,
      pct: c.total ? Math.round((c.completed / c.total) * 100) : 0,
    }));

    const xp = user?.profile?.xp ?? 0;

    res.json({
      profile: user?.profile
        ? {
            ...user.profile,
            username: user.username,
            levelInfo: calculateLevelInfo(xp),
          }
        : null,
      quests,
      weeklyProgress,
      recentSubmissions,
      recommendedProblems,
      upcomingContests,
      leaderboardPreview: topLeaderboard.map((p, idx) => ({
        position: idx + 1,
        username: p.user.username,
        displayName: p.displayName,
        xp: p.xp,
        level: p.level,
        rank: p.rank,
        isDemo: p.isDemo,
      })),
      recentPosts,
      achievements: achievements.map((a) => ({ ...a.achievement, unlockedAt: a.unlockedAt })),
      topicMastery,
    });
  })
);

export default router;
