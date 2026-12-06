import { Router } from 'express';
import { Difficulty, PlatformSource, Prisma, ProgrammingLanguage } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { AuthenticatedRequest, optionalAuth, requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { AppError, asyncHandler } from '../utils/errors';
import { advanceQuests, awardXP, evaluateAchievements } from '../services/xp.service';

const router = Router();

const createSolutionSchema = z.object({
  title: z.string().min(5).max(150),
  problemTitle: z.string().min(2).max(120),
  problemUrl: z.string().max(400).optional().nullable(),
  problemId: z.string().optional().nullable(),
  platform: z.enum(['CPVERSE', 'CODEFORCES', 'CODECHEF', 'ATCODER', 'LEETCODE', 'CSES']),
  difficulty: z.enum(['BEGINNER', 'EASY', 'MEDIUM', 'HARD', 'EXPERT']),
  tags: z.array(z.string().min(1).max(30)).min(1).max(6),
  language: z.enum(['CPP', 'JAVA', 'PYTHON']),
  approach: z.string().min(20).max(8000),
  codeSnippet: z.string().min(5).max(15000),
  timeComplexity: z.string().min(2).max(60),
  spaceComplexity: z.string().min(2).max(60),
});

const commentSchema = z.object({
  content: z.string().min(2).max(2000),
  parentId: z.string().optional().nullable(),
});

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const platform = req.query.platform ? String(req.query.platform) : undefined;
    const difficulty = req.query.difficulty ? String(req.query.difficulty) : undefined;
    const tag = req.query.tag ? String(req.query.tag).toLowerCase() : undefined;
    const search = req.query.search ? String(req.query.search).trim() : undefined;
    const sort = req.query.sort ? String(req.query.sort) : 'trending';
    const bookmarkedOnly = req.query.bookmarkedOnly === 'true';

    const where: Prisma.SolutionPostWhereInput = {};
    if (platform && platform !== 'ALL') where.platform = platform as PlatformSource;
    if (difficulty && difficulty !== 'ALL') where.difficulty = difficulty as Difficulty;
    if (tag && tag !== 'ALL') where.tags = { has: tag };
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { problemTitle: { contains: search, mode: 'insensitive' } },
        { approach: { contains: search, mode: 'insensitive' } },
      ];
    }

    let likedSet = new Set<string>();
    let bookmarkedSet = new Set<string>();
    if (req.user) {
      const [likes, bookmarks] = await Promise.all([
        prisma.like.findMany({
          where: { userId: req.user.userId, solutionPostId: { not: null } },
          select: { solutionPostId: true },
        }),
        prisma.bookmark.findMany({
          where: { userId: req.user.userId, solutionPostId: { not: null } },
          select: { solutionPostId: true },
        }),
      ]);
      likedSet = new Set(likes.map((l) => l.solutionPostId!).filter(Boolean));
      bookmarkedSet = new Set(bookmarks.map((b) => b.solutionPostId!).filter(Boolean));
      if (bookmarkedOnly) {
        where.id = { in: Array.from(bookmarkedSet) };
      }
    }

    let orderBy: Prisma.SolutionPostOrderByWithRelationInput[] = [
      { upvotesCount: 'desc' },
      { commentsCount: 'desc' },
    ];
    if (sort === 'latest') orderBy = [{ createdAt: 'desc' }];
    if (sort === 'helpful') orderBy = [{ upvotesCount: 'desc' }, { viewsCount: 'desc' }];

    const posts = await prisma.solutionPost.findMany({
      where,
      orderBy,
      take: 40,
      include: {
        author: {
          select: {
            username: true,
            profile: { select: { displayName: true, rank: true } },
          },
        },
      },
    });

    res.json({
      solutions: posts.map((post) => ({
        ...post,
        isLiked: likedSet.has(post.id),
        isBookmarked: bookmarkedSet.has(post.id),
      })),
    });
  })
);

router.post(
  '/',
  requireAuth,
  validateBody(createSolutionSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = req.body as z.infer<typeof createSolutionSchema>;
    const userId = req.user!.userId;

    const created = await prisma.$transaction(async (tx) => {
      const post = await tx.solutionPost.create({
        data: {
          authorId: userId,
          problemId: body.problemId || null,
          title: body.title,
          problemTitle: body.problemTitle,
          problemUrl: body.problemUrl || null,
          platform: body.platform as PlatformSource,
          difficulty: body.difficulty as Difficulty,
          tags: body.tags.map((t) => t.toLowerCase()),
          language: body.language as ProgrammingLanguage,
          approach: body.approach,
          codeSnippet: body.codeSnippet,
          timeComplexity: body.timeComplexity,
          spaceComplexity: body.spaceComplexity,
        },
        include: {
          author: {
            select: { username: true, profile: { select: { displayName: true, rank: true } } },
          },
        },
      });

      await awardXP(tx, {
        userId,
        amount: 60,
        sourceType: 'EDITORIAL',
        sourceId: post.id,
        description: `Published editorial: ${post.title}`,
        preventDuplicate: true,
        incrementEditorialCount: true,
      });

      await advanceQuests(tx, userId, 'PUBLISH_EDITORIAL', 1);
      return post;
    });

    await evaluateAchievements(userId);
    res.status(201).json({ solution: created, xpAwarded: 60 });
  })
);

router.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    const post = await prisma.solutionPost.findUnique({
      where: { id },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            profile: { select: { displayName: true, rank: true, level: true } },
          },
        },
        comments: {
          orderBy: { createdAt: 'asc' },
          include: {
            author: {
              select: {
                username: true,
                profile: { select: { displayName: true, rank: true } },
              },
            },
          },
        },
      },
    });

    if (!post) throw new AppError('Editorial not found', 404, 'NOT_FOUND');

    await prisma.solutionPost.update({
      where: { id },
      data: { viewsCount: { increment: 1 } },
    });

    const [like, bookmark] = req.user
      ? await Promise.all([
          prisma.like.findUnique({
            where: { userId_solutionPostId: { userId: req.user.userId, solutionPostId: id } },
          }),
          prisma.bookmark.findUnique({
            where: { userId_solutionPostId: { userId: req.user.userId, solutionPostId: id } },
          }),
        ])
      : [null, null];

    res.json({
      solution: {
        ...post,
        isLiked: Boolean(like),
        isBookmarked: Boolean(bookmark),
      },
    });
  })
);

router.post(
  '/:id/like',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    const userId = req.user!.userId;
    const post = await prisma.solutionPost.findUnique({ where: { id } });
    if (!post) throw new AppError('Editorial not found', 404, 'NOT_FOUND');

    const existing = await prisma.like.findUnique({
      where: { userId_solutionPostId: { userId, solutionPostId: id } },
    });

    if (existing) {
      await prisma.$transaction([
        prisma.like.delete({ where: { id: existing.id } }),
        prisma.solutionPost.update({
          where: { id },
          data: { upvotesCount: { decrement: 1 } },
        }),
      ]);
      res.json({ liked: false });
      return;
    }

    await prisma.$transaction(async (tx) => {
      await tx.like.create({ data: { userId, solutionPostId: id } });
      await tx.solutionPost.update({
        where: { id },
        data: { upvotesCount: { increment: 1 } },
      });
      if (post.authorId !== userId) {
        await tx.notification.create({
          data: {
            userId: post.authorId,
            type: 'UPVOTE',
            title: 'Editorial Upvoted',
            message: `@${req.user!.username} upvoted your editorial "${post.title}".`,
            link: `/solutions/${id}`,
          },
        });
      }
    });

    res.json({ liked: true });
  })
);

router.post(
  '/:id/bookmark',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    const userId = req.user!.userId;
    const post = await prisma.solutionPost.findUnique({ where: { id }, select: { id: true } });
    if (!post) throw new AppError('Editorial not found', 404, 'NOT_FOUND');

    const existing = await prisma.bookmark.findUnique({
      where: { userId_solutionPostId: { userId, solutionPostId: id } },
    });

    if (existing) {
      await prisma.bookmark.delete({ where: { id: existing.id } });
      res.json({ bookmarked: false });
      return;
    }

    await prisma.bookmark.create({ data: { userId, solutionPostId: id } });
    res.json({ bookmarked: true });
  })
);

router.post(
  '/:id/comments',
  requireAuth,
  validateBody(commentSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    const userId = req.user!.userId;
    const { content, parentId } = req.body as z.infer<typeof commentSchema>;

    const post = await prisma.solutionPost.findUnique({ where: { id } });
    if (!post) throw new AppError('Editorial not found', 404, 'NOT_FOUND');

    let parentCommentAuthorId: string | null = null;
    if (parentId) {
      const parent = await prisma.comment.findUnique({ where: { id: parentId } });
      if (!parent || parent.solutionPostId !== id) {
        throw new AppError('Parent comment not found', 404, 'NOT_FOUND');
      }
      parentCommentAuthorId = parent.authorId;
    }

    const comment = await prisma.$transaction(async (tx) => {
      const created = await tx.comment.create({
        data: {
          authorId: userId,
          solutionPostId: id,
          parentId: parentId || null,
          content,
        },
        include: {
          author: {
            select: { username: true, profile: { select: { displayName: true, rank: true } } },
          },
        },
      });

      await tx.solutionPost.update({
        where: { id },
        data: { commentsCount: { increment: 1 } },
      });

      await advanceQuests(tx, userId, 'COMMUNITY_HELP', 1);

      if (parentCommentAuthorId && parentCommentAuthorId !== userId) {
        await tx.notification.create({
          data: {
            userId: parentCommentAuthorId,
            type: 'REPLY',
            title: 'New Reply to Your Comment',
            message: `@${req.user!.username} replied on "${post.title}".`,
            link: `/solutions/${id}`,
          },
        });
      } else if (post.authorId !== userId) {
        await tx.notification.create({
          data: {
            userId: post.authorId,
            type: 'COMMENT',
            title: 'New Comment on Editorial',
            message: `@${req.user!.username} commented on "${post.title}".`,
            link: `/solutions/${id}`,
          },
        });
      }

      return created;
    });

    res.status(201).json({ comment });
  })
);

export default router;
