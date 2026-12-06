import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { AuthenticatedRequest, optionalAuth, requireAuth, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { AppError, asyncHandler } from '../utils/errors';
import { advanceQuests, awardXP, evaluateAchievements } from '../services/xp.service';

const router = Router();

const createTopicSchema = z.object({
  slug: z.string().min(2).max(60).regex(/^[a-z0-9-]+$/),
  title: z.string().min(2).max(80),
  category: z.string().min(2).max(50),
  summary: z.string().min(10).max(300),
  difficulty: z.enum(['BEGINNER', 'EASY', 'MEDIUM', 'HARD', 'EXPERT']).default('MEDIUM'),
  orderIndex: z.number().int().min(1).default(20),
  xpReward: z.number().int().min(10).max(1000).default(100),
  posX: z.number().default(400),
  posY: z.number().default(950),
  prerequisiteSlugs: z.array(z.string()).default([]),
  estimatedMinutes: z.number().int().min(5).max(300).default(45),
  lesson: z
    .object({
      title: z.string().min(3),
      easyExplanation: z.string().min(10),
      detailedConcept: z.string().min(10),
      patterns: z.array(z.object({ name: z.string(), description: z.string(), whenToUse: z.string() })).default([]),
      cppCode: z.string().default('// C++ example'),
      javaCode: z.string().default('// Java example'),
      pythonCode: z.string().default('# Python example'),
      timeComplexity: z.string().default('O(N)'),
      spaceComplexity: z.string().default('O(1)'),
      sourceLinks: z.array(z.object({ label: z.string(), url: z.string(), source: z.string() })).default([]),
    })
    .optional(),
});

const updateLessonSchema = z.object({
  title: z.string().min(3).optional(),
  easyExplanation: z.string().min(10).optional(),
  detailedConcept: z.string().min(10).optional(),
  patterns: z.array(z.object({ name: z.string(), description: z.string(), whenToUse: z.string() })).optional(),
  cppCode: z.string().optional(),
  javaCode: z.string().optional(),
  pythonCode: z.string().optional(),
  timeComplexity: z.string().optional(),
  spaceComplexity: z.string().optional(),
  sourceLinks: z.array(z.object({ label: z.string(), url: z.string(), source: z.string() })).optional(),
});

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const topics = await prisma.topic.findMany({
      orderBy: { orderIndex: 'asc' },
      include: { _count: { select: { lessons: true } } },
    });

    const progressRows = req.user
      ? await prisma.userProgress.findMany({
          where: { userId: req.user.userId },
        })
      : [];

    const progressByTopicId = new Map(progressRows.map((p) => [p.topicId, p]));
    const completedSlugSet = new Set(
      topics.filter((t) => progressByTopicId.get(t.id)?.completed).map((t) => t.slug)
    );

    const enriched = topics.map((t) => {
      const prog = progressByTopicId.get(t.id);
      const prereqsMet =
        t.prerequisiteSlugs.length === 0 ||
        t.prerequisiteSlugs.every((slug) => completedSlugSet.has(slug));

      return {
        ...t,
        completed: Boolean(prog?.completed),
        progressPct: prog?.progressPct ?? 0,
        unlocked: req.user ? prereqsMet || Boolean(prog?.completed) : t.prerequisiteSlugs.length === 0,
      };
    });

    res.json({ topics: enriched });
  })
);

router.get(
  '/:slug',
  optionalAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const slug = String(req.params.slug);
    const topic = await prisma.topic.findUnique({
      where: { slug },
      include: { lessons: { orderBy: { orderIndex: 'asc' } } },
    });

    if (!topic) {
      throw new AppError('DSA topic not found', 404, 'NOT_FOUND');
    }

    const [practiceProblems, relatedSolutions, allTopics, userProgressRows] = await Promise.all([
      prisma.problem.findMany({
        where: {
          OR: [{ topicSlug: slug }, { tags: { has: slug } }],
        },
        take: 10,
        select: {
          id: true,
          slug: true,
          title: true,
          platform: true,
          difficulty: true,
          rating: true,
          xpReward: true,
          isOwned: true,
          externalUrl: true,
        },
      }),
      prisma.solutionPost.findMany({
        where: { tags: { has: slug } },
        take: 4,
        orderBy: { upvotesCount: 'desc' },
        select: {
          id: true,
          title: true,
          problemTitle: true,
          upvotesCount: true,
          timeComplexity: true,
          author: { select: { username: true } },
        },
      }),
      prisma.topic.findMany({ select: { id: true, slug: true, title: true } }),
      req.user
        ? prisma.userProgress.findMany({ where: { userId: req.user.userId, completed: true } })
        : Promise.resolve([]),
    ]);

    const completedTopicIds = new Set(userProgressRows.map((p) => p.topicId));
    const completedSlugSet = new Set(
      allTopics.filter((t) => completedTopicIds.has(t.id)).map((t) => t.slug)
    );
    const completed = completedTopicIds.has(topic.id);
    const unlocked =
      topic.prerequisiteSlugs.length === 0 ||
      completed ||
      topic.prerequisiteSlugs.every((p) => completedSlugSet.has(p));

    const prerequisites = allTopics.filter((t) => topic.prerequisiteSlugs.includes(t.slug));

    res.json({
      topic: {
        ...topic,
        completed,
        unlocked,
        prerequisites,
      },
      practiceProblems,
      relatedSolutions,
    });
  })
);

router.post(
  '/:slug/complete',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const slug = String(req.params.slug);
    const userId = req.user!.userId;

    const topic = await prisma.topic.findUnique({ where: { slug } });
    if (!topic) {
      throw new AppError('DSA topic not found', 404, 'NOT_FOUND');
    }

    if (topic.prerequisiteSlugs.length > 0) {
      const prereqTopics = await prisma.topic.findMany({
        where: { slug: { in: topic.prerequisiteSlugs } },
        select: { id: true, title: true },
      });
      const completedPrereqs = await prisma.userProgress.findMany({
        where: {
          userId,
          topicId: { in: prereqTopics.map((p) => p.id) },
          completed: true,
        },
      });
      if (completedPrereqs.length < prereqTopics.length) {
        const missing = prereqTopics
          .filter((p) => !completedPrereqs.some((c) => c.topicId === p.id))
          .map((p) => p.title);
        throw new AppError(
          `Complete prerequisite topics first: ${missing.join(', ')}`,
          400,
          'PREREQUISITES_NOT_MET'
        );
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.userProgress.findUnique({
        where: { userId_topicId: { userId, topicId: topic.id } },
      });

      if (existing?.completed) {
        return { alreadyCompleted: true, xpAwarded: 0 };
      }

      await tx.userProgress.upsert({
        where: { userId_topicId: { userId, topicId: topic.id } },
        create: {
          userId,
          topicId: topic.id,
          completed: true,
          progressPct: 100,
          completedAt: new Date(),
        },
        update: {
          completed: true,
          progressPct: 100,
          completedAt: new Date(),
        },
      });

      const xpRes = await awardXP(tx, {
        userId,
        amount: topic.xpReward,
        sourceType: 'TOPIC_COMPLETE',
        sourceId: topic.id,
        description: `Mastered DSA Topic: ${topic.title}`,
        preventDuplicate: true,
      });

      await advanceQuests(tx, userId, 'COMPLETE_TOPIC', 1);

      return { alreadyCompleted: false, xpAwarded: xpRes.awarded, leveledUp: xpRes.leveledUp };
    });

    const newlyUnlocked = await evaluateAchievements(userId);
    res.json({ ...result, newlyUnlockedAchievements: newlyUnlocked });
  })
);

router.post(
  '/',
  requireAuth,
  requireRole('ADMIN'),
  validateBody(createTopicSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof createTopicSchema>;
    const created = await prisma.topic.create({
      data: {
        slug: body.slug,
        title: body.title,
        category: body.category,
        summary: body.summary,
        difficulty: body.difficulty,
        orderIndex: body.orderIndex,
        xpReward: body.xpReward,
        posX: body.posX,
        posY: body.posY,
        prerequisiteSlugs: body.prerequisiteSlugs,
        estimatedMinutes: body.estimatedMinutes,
        lessons: body.lesson
          ? {
              create: {
                slug: `${body.slug}-core-lesson`,
                title: body.lesson.title,
                orderIndex: 1,
                easyExplanation: body.lesson.easyExplanation,
                detailedConcept: body.lesson.detailedConcept,
                patterns: body.lesson.patterns,
                cppCode: body.lesson.cppCode,
                javaCode: body.lesson.javaCode,
                pythonCode: body.lesson.pythonCode,
                timeComplexity: body.lesson.timeComplexity,
                spaceComplexity: body.lesson.spaceComplexity,
                sourceLinks: body.lesson.sourceLinks,
              },
            }
          : undefined,
      },
      include: { lessons: true },
    });
    res.status(201).json({ topic: created });
  })
);

router.put(
  '/lessons/:lessonId',
  requireAuth,
  requireRole('ADMIN'),
  validateBody(updateLessonSchema),
  asyncHandler(async (req, res) => {
    const lessonId = String(req.params.lessonId);
    const updated = await prisma.lesson.update({
      where: { id: lessonId },
      data: req.body as z.infer<typeof updateLessonSchema>,
    });
    res.json({ lesson: updated });
  })
);

export default router;
