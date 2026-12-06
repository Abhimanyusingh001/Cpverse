import { Router } from 'express';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../utils/errors';

const router = Router();

router.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const [
      usersCount,
      problemsCount,
      topicsCount,
      contestsCount,
      solutionsCount,
      topUsers,
      featuredTopics,
      featuredContests,
      featuredSolutions,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.problem.count(),
      prisma.topic.count(),
      prisma.contest.count({ where: { isPublished: true } }),
      prisma.solutionPost.count(),
      prisma.userProfile.findMany({
        orderBy: { xp: 'desc' },
        take: 5,
        include: {
          user: { select: { username: true } },
        },
      }),
      prisma.topic.findMany({
        orderBy: { orderIndex: 'asc' },
        take: 19,
        select: {
          id: true,
          slug: true,
          title: true,
          category: true,
          difficulty: true,
          xpReward: true,
          posX: true,
          posY: true,
          prerequisiteSlugs: true,
        },
      }),
      prisma.contest.findMany({
        where: { isPublished: true },
        orderBy: { startTime: 'asc' },
        take: 3,
        include: {
          _count: { select: { problems: true, participants: true } },
        },
      }),
      prisma.solutionPost.findMany({
        orderBy: { upvotesCount: 'desc' },
        take: 3,
        include: {
          author: {
            select: {
              username: true,
              profile: { select: { displayName: true, rank: true } },
            },
          },
        },
      }),
    ]);

    res.json({
      stats: {
        usersCount,
        problemsCount,
        topicsCount,
        contestsCount,
        solutionsCount,
      },
      leaderboardPreview: topUsers.map((p, idx) => ({
        position: idx + 1,
        username: p.user.username,
        displayName: p.displayName,
        xp: p.xp,
        level: p.level,
        rank: p.rank,
        problemsSolved: p.problemsSolved,
        isDemo: p.isDemo,
      })),
      topicsGraph: featuredTopics,
      featuredContests,
      featuredSolutions,
    });
  })
);

export default router;
