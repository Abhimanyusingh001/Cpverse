import { Router } from 'express';
import axios from 'axios';
import { Difficulty, PlatformSource, Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { AuthenticatedRequest, optionalAuth, requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { AppError, asyncHandler } from '../utils/errors';
import { advanceQuests, awardXP, evaluateAchievements } from '../services/xp.service';

const router = Router();

let lastCfSyncAt = 0;
const CF_SYNC_COOLDOWN_MS = 5 * 60 * 1000;

const curateExternalSchema = z.object({
  title: z.string().min(3).max(120),
  platform: z.enum(['CODEFORCES', 'CODECHEF', 'ATCODER', 'LEETCODE', 'CSES']),
  externalUrl: z.string().url(),
  difficulty: z.enum(['BEGINNER', 'EASY', 'MEDIUM', 'HARD', 'EXPERT']),
  rating: z.coerce.number().int().min(400).max(3800).optional(),
  tags: z.array(z.string().min(1).max(30)).min(1).max(6),
  topicSlug: z.string().optional(),
  notes: z.string().max(400).optional(),
});

function mapRatingToDifficulty(rating?: number): Difficulty {
  if (!rating) return 'MEDIUM';
  if (rating < 1000) return 'BEGINNER';
  if (rating < 1300) return 'EASY';
  if (rating < 1700) return 'MEDIUM';
  if (rating < 2100) return 'HARD';
  return 'EXPERT';
}

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const platform = req.query.platform ? String(req.query.platform) : undefined;
    const difficulty = req.query.difficulty ? String(req.query.difficulty) : undefined;
    const tag = req.query.tag ? String(req.query.tag).toLowerCase() : undefined;
    const search = req.query.search ? String(req.query.search).trim() : undefined;
    const sort = req.query.sort ? String(req.query.sort) : 'newest';
    const bookmarkedOnly = req.query.bookmarkedOnly === 'true';
    const solvedOnly = req.query.solvedOnly === 'true';
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 24)));

    const where: Prisma.ProblemWhereInput = {};
    if (platform && platform !== 'ALL') {
      where.platform = platform as PlatformSource;
    }
    if (difficulty && difficulty !== 'ALL') {
      where.difficulty = difficulty as Difficulty;
    }
    if (tag && tag !== 'ALL') {
      where.tags = { has: tag };
    }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { externalId: { contains: search, mode: 'insensitive' } },
        { tags: { has: search.toLowerCase() } },
      ];
    }

    let userBookmarks = new Set<string>();
    let userSolved = new Set<string>();
    let userSelfReported = new Set<string>();

    if (req.user) {
      const [bRows, sRows] = await Promise.all([
        prisma.bookmark.findMany({
          where: { userId: req.user.userId, problemId: { not: null } },
          select: { problemId: true },
        }),
        prisma.submission.findMany({
          where: { userId: req.user.userId, verdict: { in: ['ACCEPTED', 'SELF_REPORTED'] } },
          select: { problemId: true, verdict: true },
        }),
      ]);
      userBookmarks = new Set(bRows.map((b) => b.problemId!).filter(Boolean));
      for (const s of sRows) {
        if (s.verdict === 'ACCEPTED') userSolved.add(s.problemId);
        if (s.verdict === 'SELF_REPORTED') userSelfReported.add(s.problemId);
      }

      if (bookmarkedOnly) {
        where.id = { in: Array.from(userBookmarks) };
      }
      if (solvedOnly) {
        const allSolved = Array.from(new Set([...userSolved, ...userSelfReported]));
        where.id = where.id
          ? { in: allSolved.filter((id) => userBookmarks.has(id)) }
          : { in: allSolved };
      }
    }

    let orderBy: Prisma.ProblemOrderByWithRelationInput = { createdAt: 'desc' };
    if (sort === 'xp') orderBy = { xpReward: 'desc' };
    if (sort === 'rating') orderBy = { rating: 'asc' };
    if (sort === 'accepted') orderBy = { acceptedCount: 'desc' };

    const [total, rows] = await Promise.all([
      prisma.problem.count({ where }),
      prisma.problem.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          slug: true,
          title: true,
          platform: true,
          isOwned: true,
          externalId: true,
          externalUrl: true,
          sourceAttribution: true,
          difficulty: true,
          rating: true,
          tags: true,
          topicSlug: true,
          xpReward: true,
          acceptedCount: true,
          submissionCount: true,
          createdAt: true,
        },
      }),
    ]);

    res.json({
      total,
      page,
      limit,
      problems: rows.map((p) => ({
        ...p,
        isBookmarked: userBookmarks.has(p.id),
        isSolved: userSolved.has(p.id),
        isSelfReported: userSelfReported.has(p.id),
      })),
    });
  })
);

router.post(
  '/sync/codeforces',
  requireAuth,
  asyncHandler(async (_req, res) => {
    const now = Date.now();
    if (now - lastCfSyncAt < CF_SYNC_COOLDOWN_MS) {
      const remainingSec = Math.ceil((CF_SYNC_COOLDOWN_MS - (now - lastCfSyncAt)) / 1000);
      res.json({
        synced: 0,
        cached: true,
        message: `Using cached Codeforces problemset (next live refresh available in ${remainingSec}s).`,
      });
      return;
    }

    try {
      const response = await axios.get<{
        status: string;
        result?: {
          problems: Array<{
            contestId?: number;
            index?: string;
            name?: string;
            rating?: number;
            tags?: string[];
          }>;
        };
      }>('https://codeforces.com/api/problemset.problems', {
        timeout: 8000,
      });

      if (response.data.status !== 'OK' || !response.data.result?.problems) {
        throw new AppError('Codeforces API returned unexpected payload', 502, 'EXTERNAL_API_ERROR');
      }

      const candidates = response.data.result.problems
        .filter((p) => p.contestId && p.index && p.name && p.rating && p.rating >= 800 && p.rating <= 2000)
        .slice(0, 18);

      let synced = 0;
      for (const p of candidates) {
        const extId = `${p.contestId}${p.index}`;
        const slug = `cf-${p.contestId}-${String(p.index).toLowerCase()}`;
        const url = `https://codeforces.com/problemset/problem/${p.contestId}/${p.index}`;
        const difficulty = mapRatingToDifficulty(p.rating);
        const cleanTags = (p.tags || ['implementation']).slice(0, 4).map((t) => t.toLowerCase());

        await prisma.problem.upsert({
          where: { slug },
          create: {
            slug,
            title: `${p.name} (CF ${extId})`,
            platform: 'CODEFORCES',
            isOwned: false,
            externalId: extId,
            externalUrl: url,
            sourceAttribution: 'Codeforces Public API (External Link)',
            difficulty,
            rating: p.rating ?? 1000,
            tags: cleanTags,
            statement: `Synced from the official Codeforces Public API. Open ${url} in a new tab to read the full problem statement and submit on Codeforces.`,
            inputFormat: 'Refer to the official Codeforces problem page.',
            outputFormat: 'Refer to the official Codeforces problem page.',
            constraints: 'External Judge (Codeforces)',
            xpReward: Math.min(140, Math.max(40, Math.round((p.rating ?? 1000) / 20))),
          },
          update: {
            rating: p.rating ?? 1000,
            tags: cleanTags,
          },
        });
        synced += 1;
      }

      lastCfSyncAt = now;
      res.json({
        synced,
        cached: false,
        message: `Synced ${synced} problems from Codeforces Public API.`,
      });
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError(
        'Could not reach Codeforces Public API right now (network or rate limit). Existing seeded problems remain available.',
        503,
        'CODEFORCES_UNREACHABLE'
      );
    }
  })
);

router.post(
  '/curate',
  requireAuth,
  validateBody(curateExternalSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = req.body as z.infer<typeof curateExternalSchema>;
    const slugBase = body.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);
    const slug = `${body.platform.toLowerCase()}-${slugBase}-${Date.now().toString(36).slice(-4)}`;

    const created = await prisma.problem.create({
      data: {
        slug,
        title: body.title,
        platform: body.platform,
        isOwned: false,
        externalUrl: body.externalUrl,
        sourceAttribution: `${body.platform} (Community Curated Link)`,
        difficulty: body.difficulty,
        rating: body.rating ?? null,
        tags: body.tags.map((t) => t.toLowerCase()),
        topicSlug: body.topicSlug || null,
        statement:
          body.notes ||
          `Community-curated external problem on ${body.platform}. Open the official external URL in a new tab to view the statement.`,
        inputFormat: `Refer to ${body.platform}.`,
        outputFormat: `Refer to ${body.platform}.`,
        constraints: `External Judge (${body.platform})`,
        xpReward: 45,
        authorId: req.user!.userId,
      },
    });

    res.status(201).json({ problem: created });
  })
);

router.get(
  '/:slug',
  optionalAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const slug = String(req.params.slug);
    const problem = await prisma.problem.findUnique({
      where: { slug },
      include: {
        testCases: {
          where: { isHidden: false },
          orderBy: { orderIndex: 'asc' },
          select: {
            id: true,
            input: true,
            expectedOutput: true,
            explanation: true,
            orderIndex: true,
          },
        },
        _count: { select: { testCases: true } },
      },
    });

    if (!problem) {
      throw new AppError('Problem not found', 404, 'NOT_FOUND');
    }

    const [bookmark, userSubmissions] = await Promise.all([
      req.user
        ? prisma.bookmark.findUnique({
            where: {
              userId_problemId: { userId: req.user.userId, problemId: problem.id },
            },
          })
        : Promise.resolve(null),
      req.user
        ? prisma.submission.findMany({
            where: { userId: req.user.userId, problemId: problem.id },
            orderBy: { createdAt: 'desc' },
            take: 15,
            select: {
              id: true,
              language: true,
              verdict: true,
              passedCases: true,
              totalCases: true,
              executionMs: true,
              isVerified: true,
              xpAwarded: true,
              createdAt: true,
              sourceCode: true,
            },
          })
        : Promise.resolve([]),
    ]);

    res.json({
      problem: {
        ...problem,
        hiddenTestCasesCount: Math.max(0, problem._count.testCases - problem.testCases.length),
        isBookmarked: Boolean(bookmark),
        isSolved: userSubmissions.some((s) => s.verdict === 'ACCEPTED'),
        isSelfReported: userSubmissions.some((s) => s.verdict === 'SELF_REPORTED'),
      },
      submissions: userSubmissions,
    });
  })
);

router.post(
  '/:slug/bookmark',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const slug = String(req.params.slug);
    const problem = await prisma.problem.findUnique({ where: { slug }, select: { id: true } });
    if (!problem) throw new AppError('Problem not found', 404, 'NOT_FOUND');

    const existing = await prisma.bookmark.findUnique({
      where: { userId_problemId: { userId: req.user!.userId, problemId: problem.id } },
    });

    if (existing) {
      await prisma.bookmark.delete({ where: { id: existing.id } });
      res.json({ bookmarked: false });
      return;
    }

    await prisma.bookmark.create({
      data: { userId: req.user!.userId, problemId: problem.id },
    });
    res.json({ bookmarked: true });
  })
);

router.post(
  '/:slug/self-report',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const slug = String(req.params.slug);
    const userId = req.user!.userId;
    const problem = await prisma.problem.findUnique({ where: { slug } });
    if (!problem) throw new AppError('Problem not found', 404, 'NOT_FOUND');
    if (problem.isOwned) {
      throw new AppError(
        'CPVERSE-owned problems must be verified via Judge0 submission in the IDE.',
        400,
        'VERIFIED_JUDGE_REQUIRED'
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const prior = await tx.submission.findFirst({
        where: { userId, problemId: problem.id, verdict: 'SELF_REPORTED' },
      });

      const sub = await tx.submission.create({
        data: {
          userId,
          problemId: problem.id,
          language: 'CPP',
          sourceCode: `// Self-reported external solve on ${problem.platform}: ${problem.externalUrl || ''}`,
          verdict: 'SELF_REPORTED',
          isVerified: false,
          xpAwarded: prior ? 0 : 15,
        },
      });

      if (!prior) {
        await awardXP(tx, {
          userId,
          amount: 15,
          sourceType: 'EXTERNAL_SELF_REPORT',
          sourceId: problem.id,
          description: `Tracked external solve: ${problem.title} (Self-Reported)`,
          preventDuplicate: true,
        });
        await advanceQuests(tx, userId, 'SOLVE_PROBLEMS', 1);
      }

      return { submission: sub, xpAwarded: prior ? 0 : 15 };
    });

    await evaluateAchievements(userId);
    res.json(result);
  })
);

export default router;
