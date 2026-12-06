import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { AuthenticatedRequest, optionalAuth, requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { AppError, asyncHandler } from '../utils/errors';
import { calculateLevelInfo } from '../utils/ranks';

const router = Router();

const updateProfileSchema = z.object({
  displayName: z.string().min(2).max(50),
  bio: z.string().max(400).default(''),
  avatarUrl: z.string().url().or(z.literal('')).optional().nullable(),
  country: z.string().max(60).optional().nullable(),
  codeforcesHandle: z.string().max(40).optional().nullable(),
  leetcodeHandle: z.string().max(40).optional().nullable(),
  codechefHandle: z.string().max(40).optional().nullable(),
  atcoderHandle: z.string().max(40).optional().nullable(),
  githubHandle: z.string().max(40).optional().nullable(),
  websiteUrl: z.string().url().or(z.literal('')).optional().nullable(),
});

router.get(
  '/:username',
  optionalAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const username = String(req.params.username);
    const user = await prisma.user.findFirst({
      where: { username: { equals: username, mode: 'insensitive' } },
      select: {
        id: true,
        username: true,
        role: true,
        createdAt: true,
        profile: true,
        _count: { select: { followers: true, following: true } },
      },
    });

    if (!user || !user.profile) {
      throw new AppError('User profile not found', 404, 'NOT_FOUND');
    }

    const [
      achievements,
      heatmap,
      recentSubmissions,
      recentXp,
      contestHistory,
      topics,
      userTopicProgress,
      recentSolutions,
      isFollowingRow,
    ] = await Promise.all([
      prisma.userAchievement.findMany({
        where: { userId: user.id },
        include: { achievement: true },
        orderBy: { unlockedAt: 'desc' },
      }),
      prisma.dailyActivity.findMany({
        where: { userId: user.id },
        orderBy: { dateKey: 'asc' },
        take: 365,
      }),
      prisma.submission.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          problem: { select: { slug: true, title: true, difficulty: true, platform: true } },
        },
      }),
      prisma.xPTransaction.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 15,
      }),
      prisma.contestParticipant.findMany({
        where: { userId: user.id },
        orderBy: { joinedAt: 'desc' },
        take: 10,
        include: {
          contest: { select: { id: true, title: true, startTime: true, status: true } },
        },
      }),
      prisma.topic.findMany({ select: { id: true, slug: true, title: true, category: true } }),
      prisma.userProgress.findMany({ where: { userId: user.id, completed: true } }),
      prisma.solutionPost.findMany({
        where: { authorId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: { id: true, title: true, problemTitle: true, upvotesCount: true, createdAt: true },
      }),
      req.user
        ? prisma.follow.findUnique({
            where: {
              followerId_followingId: {
                followerId: req.user.userId,
                followingId: user.id,
              },
            },
          })
        : Promise.resolve(null),
    ]);

    const completedTopicIds = new Set(userTopicProgress.map((p) => p.topicId));
    const categoryStats: Record<string, { total: number; completed: number }> = {};
    for (const t of topics) {
      if (!categoryStats[t.category]) categoryStats[t.category] = { total: 0, completed: 0 };
      categoryStats[t.category].total += 1;
      if (completedTopicIds.has(t.id)) categoryStats[t.category].completed += 1;
    }

    const topicMastery = Object.entries(categoryStats).map(([category, stats]) => ({
      category,
      total: stats.total,
      completed: stats.completed,
      pct: stats.total ? Math.round((stats.completed / stats.total) * 100) : 0,
    }));

    res.json({
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        createdAt: user.createdAt,
        followersCount: user._count.followers,
        followingCount: user._count.following,
        isFollowing: Boolean(isFollowingRow),
        isOwnProfile: req.user?.userId === user.id,
        profile: {
          ...user.profile,
          levelInfo: calculateLevelInfo(user.profile.xp),
        },
      },
      achievements: achievements.map((ua) => ({
        ...ua.achievement,
        unlockedAt: ua.unlockedAt,
      })),
      heatmap,
      recentSubmissions,
      recentXp,
      contestHistory,
      topicMastery,
      recentSolutions,
    });
  })
);

router.patch(
  '/me/profile',
  requireAuth,
  validateBody(updateProfileSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = req.body as z.infer<typeof updateProfileSchema>;
    const updated = await prisma.userProfile.update({
      where: { userId: req.user!.userId },
      data: {
        displayName: body.displayName,
        bio: body.bio,
        avatarUrl: body.avatarUrl || null,
        country: body.country || null,
        codeforcesHandle: body.codeforcesHandle || null,
        leetcodeHandle: body.leetcodeHandle || null,
        codechefHandle: body.codechefHandle || null,
        atcoderHandle: body.atcoderHandle || null,
        githubHandle: body.githubHandle || null,
        websiteUrl: body.websiteUrl || null,
      },
    });

    res.json({
      profile: {
        ...updated,
        levelInfo: calculateLevelInfo(updated.xp),
      },
    });
  })
);

router.post(
  '/:username/follow',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const targetUsername = String(req.params.username);
    const target = await prisma.user.findFirst({
      where: { username: { equals: targetUsername, mode: 'insensitive' } },
      select: { id: true, username: true },
    });

    if (!target) {
      throw new AppError('Target user not found', 404, 'NOT_FOUND');
    }
    if (target.id === req.user!.userId) {
      throw new AppError('You cannot follow yourself', 400, 'INVALID_ACTION');
    }

    const existing = await prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: req.user!.userId,
          followingId: target.id,
        },
      },
    });

    if (existing) {
      await prisma.follow.delete({ where: { id: existing.id } });
      res.json({ following: false });
      return;
    }

    await prisma.$transaction(async (tx) => {
      await tx.follow.create({
        data: {
          followerId: req.user!.userId,
          followingId: target.id,
        },
      });
      await tx.notification.create({
        data: {
          userId: target.id,
          type: 'FOLLOW',
          title: 'New Follower',
          message: `@${req.user!.username} started following your CPVERSE journey.`,
          link: `/u/${req.user!.username}`,
        },
      });
    });

    res.json({ following: true });
  })
);

export default router;
