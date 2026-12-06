import { Router } from 'express';
import { Difficulty, QuestCategory, QuestFrequency, ReportStatus, UserRole } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { AuthenticatedRequest, requireAuth, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { AppError, asyncHandler } from '../utils/errors';

const router = Router();

router.use(requireAuth, requireRole('ADMIN'));

const updateUserSchema = z.object({
  role: z.enum(['USER', 'MODERATOR', 'ADMIN']).optional(),
  isBanned: z.boolean().optional(),
});

const createOwnedProblemSchema = z.object({
  title: z.string().min(3).max(120),
  slug: z.string().min(3).max(80).regex(/^[a-z0-9-]+$/),
  difficulty: z.enum(['BEGINNER', 'EASY', 'MEDIUM', 'HARD', 'EXPERT']),
  rating: z.coerce.number().int().min(400).max(3500).optional(),
  topicSlug: z.string().optional(),
  tags: z.array(z.string()).default([]),
  statement: z.string().min(15),
  inputFormat: z.string().default(''),
  outputFormat: z.string().default(''),
  constraints: z.string().default(''),
  timeLimitMs: z.coerce.number().int().min(500).max(10000).default(2000),
  memoryLimitMb: z.coerce.number().int().min(32).max(1024).default(256),
  xpReward: z.coerce.number().int().min(20).max(500).default(80),
  sampleInput: z.string().min(1),
  sampleOutput: z.string().min(1),
  hiddenInput: z.string().optional(),
  hiddenOutput: z.string().optional(),
});

const addTestCaseSchema = z.object({
  input: z.string().min(1),
  expectedOutput: z.string().min(1),
  isHidden: z.boolean().default(true),
  explanation: z.string().optional(),
});

const createQuestSchema = z.object({
  code: z.string().min(3).max(50).regex(/^[a-z0-9_]+$/),
  title: z.string().min(3).max(80),
  description: z.string().min(10).max(240),
  frequency: z.enum(['DAILY', 'WEEKLY']),
  category: z.enum([
    'SOLVE_PROBLEMS',
    'COMPLETE_TOPIC',
    'PUBLISH_EDITORIAL',
    'JOIN_CONTEST',
    'ARENA_GAME',
    'COMMUNITY_HELP',
  ]),
  targetCount: z.coerce.number().int().min(1).max(20),
  xpReward: z.coerce.number().int().min(20).max(500),
});

const createAchievementSchema = z.object({
  code: z.string().min(3).max(50).regex(/^[a-z0-9_]+$/),
  title: z.string().min(3).max(80),
  description: z.string().min(10).max(240),
  tier: z.enum(['BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND']).default('GOLD'),
  xpBonus: z.coerce.number().int().min(20).max(1000),
  criteriaType: z.enum([
    'PROBLEMS_SOLVED',
    'XP_TOTAL',
    'STREAK',
    'TOPICS_COMPLETED',
    'EDITORIALS_PUBLISHED',
    'CONTESTS_JOINED',
  ]),
  threshold: z.coerce.number().int().min(1).max(100000),
});

router.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const [users, problems, topics, contests, quests, achievements, reports] = await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
        select: {
          id: true,
          email: true,
          username: true,
          role: true,
          isBanned: true,
          createdAt: true,
          profile: { select: { displayName: true, xp: true, rank: true, isDemo: true } },
        },
      }),
      prisma.problem.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
        select: {
          id: true,
          slug: true,
          title: true,
          platform: true,
          isOwned: true,
          difficulty: true,
          xpReward: true,
          _count: { select: { testCases: true, submissions: true } },
        },
      }),
      prisma.topic.findMany({
        orderBy: { orderIndex: 'asc' },
        select: { id: true, slug: true, title: true, category: true, difficulty: true, xpReward: true },
      }),
      prisma.contest.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          status: true,
          type: true,
          durationMinutes: true,
          _count: { select: { participants: true, problems: true } },
        },
      }),
      prisma.quest.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.achievement.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.contentReport.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          reporter: { select: { username: true } },
          solutionPost: { select: { id: true, title: true } },
          communityPost: { select: { id: true, title: true } },
        },
      }),
    ]);

    res.json({ users, problems, topics, contests, quests, achievements, reports });
  })
);

router.patch(
  '/users/:userId',
  validateBody(updateUserSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const userId = String(req.params.userId);
    const body = req.body as z.infer<typeof updateUserSchema>;
    if (userId === req.user!.userId && body.isBanned) {
      throw new AppError('You cannot ban your own admin account', 400, 'BAD_REQUEST');
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        role: body.role as UserRole | undefined,
        isBanned: body.isBanned,
      },
      select: { id: true, username: true, role: true, isBanned: true },
    });

    res.json({ user: updated });
  })
);

router.post(
  '/problems',
  validateBody(createOwnedProblemSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = req.body as z.infer<typeof createOwnedProblemSchema>;
    const cases = [
      { input: body.sampleInput, expectedOutput: body.sampleOutput, isHidden: false, orderIndex: 0 },
    ];
    if (body.hiddenInput && body.hiddenOutput) {
      cases.push({
        input: body.hiddenInput,
        expectedOutput: body.hiddenOutput,
        isHidden: true,
        orderIndex: 1,
      });
    }

    const problem = await prisma.problem.create({
      data: {
        slug: body.slug,
        title: body.title,
        platform: 'CPVERSE',
        isOwned: true,
        sourceAttribution: 'CPVERSE Original (Admin)',
        difficulty: body.difficulty as Difficulty,
        rating: body.rating ?? null,
        topicSlug: body.topicSlug || null,
        tags: body.tags,
        statement: body.statement,
        inputFormat: body.inputFormat,
        outputFormat: body.outputFormat,
        constraints: body.constraints,
        timeLimitMs: body.timeLimitMs,
        memoryLimitMb: body.memoryLimitMb,
        xpReward: body.xpReward,
        authorId: req.user!.userId,
        testCases: { create: cases },
      },
    });

    res.status(201).json({ problem });
  })
);

router.post(
  '/problems/:problemId/testcases',
  validateBody(addTestCaseSchema),
  asyncHandler(async (req, res) => {
    const problemId = String(req.params.problemId);
    const body = req.body as z.infer<typeof addTestCaseSchema>;
    const count = await prisma.problemTestCase.count({ where: { problemId } });

    const tc = await prisma.problemTestCase.create({
      data: {
        problemId,
        input: body.input,
        expectedOutput: body.expectedOutput,
        isHidden: body.isHidden,
        explanation: body.explanation || null,
        orderIndex: count,
      },
    });
    res.status(201).json({ testCase: tc });
  })
);

router.post(
  '/quests',
  validateBody(createQuestSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof createQuestSchema>;
    const quest = await prisma.quest.create({
      data: {
        code: body.code,
        title: body.title,
        description: body.description,
        frequency: body.frequency as QuestFrequency,
        category: body.category as QuestCategory,
        targetCount: body.targetCount,
        xpReward: body.xpReward,
      },
    });
    res.status(201).json({ quest });
  })
);

router.post(
  '/achievements',
  validateBody(createAchievementSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof createAchievementSchema>;
    const achievement = await prisma.achievement.create({
      data: {
        code: body.code,
        title: body.title,
        description: body.description,
        tier: body.tier,
        xpBonus: body.xpBonus,
        criteria: { type: body.criteriaType, threshold: body.threshold },
      },
    });
    res.status(201).json({ achievement });
  })
);

router.patch(
  '/reports/:reportId',
  validateBody(
    z.object({
      status: z.enum(['REVIEWED', 'RESOLVED', 'DISMISSED']),
      deletePost: z.boolean().optional(),
      adminNotes: z.string().max(400).optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const reportId = String(req.params.reportId);
    const { status, deletePost, adminNotes } = req.body as {
      status: ReportStatus;
      deletePost?: boolean;
      adminNotes?: string;
    };

    const report = await prisma.contentReport.findUnique({ where: { id: reportId } });
    if (!report) throw new AppError('Report not found', 404, 'NOT_FOUND');

    await prisma.$transaction(async (tx) => {
      await tx.contentReport.update({
        where: { id: reportId },
        data: { status, adminNotes: adminNotes || null },
      });

      if (deletePost) {
        if (report.solutionPostId) {
          await tx.solutionPost.delete({ where: { id: report.solutionPostId } }).catch(() => {});
        }
        if (report.communityPostId) {
          await tx.communityPost.delete({ where: { id: report.communityPostId } }).catch(() => {});
        }
      }
    });

    res.json({ ok: true });
  })
);

router.delete(
  '/contests/:contestId',
  asyncHandler(async (req, res) => {
    const contestId = String(req.params.contestId);
    await prisma.contest.delete({ where: { id: contestId } });
    res.json({ ok: true });
  })
);

export default router;
