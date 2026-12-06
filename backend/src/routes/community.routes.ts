import { Router } from 'express';
import { CommunityCategory } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { AuthenticatedRequest, optionalAuth, requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { AppError, asyncHandler } from '../utils/errors';

const router = Router();

const createPostSchema = z.object({
  category: z.enum(['UPCOMING_CONTEST', 'POST_CONTEST', 'EDITORIAL_THREAD', 'ANNOUNCEMENT', 'CHALLENGE']),
  title: z.string().min(4).max(140),
  content: z.string().min(10).max(5000),
  contestId: z.string().optional().nullable(),
  tags: z.array(z.string()).max(5).default([]),
});

const createGroupSchema = z.object({
  name: z.string().min(3).max(80),
  description: z.string().min(10).max(400),
  focusTopic: z.string().min(2).max(60),
});

const reportSchema = z.object({
  solutionPostId: z.string().optional().nullable(),
  communityPostId: z.string().optional().nullable(),
  reason: z.string().min(5).max(500),
});

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const category = req.query.category ? String(req.query.category) : undefined;
    const where =
      category && category !== 'ALL' ? { category: category as CommunityCategory } : undefined;

    const [posts, groups] = await Promise.all([
      prisma.communityPost.findMany({
        where,
        orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
        take: 30,
        include: {
          author: {
            select: { username: true, profile: { select: { displayName: true, rank: true } } },
          },
          contest: { select: { id: true, title: true } },
          comments: {
            orderBy: { createdAt: 'asc' },
            include: {
              author: { select: { username: true } },
            },
          },
        },
      }),
      prisma.studyGroup.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          owner: { select: { username: true } },
          members: { select: { userId: true } },
          _count: { select: { members: true } },
        },
      }),
    ]);

    res.json({
      posts,
      studyGroups: groups.map((g) => ({
        id: g.id,
        name: g.name,
        slug: g.slug,
        description: g.description,
        focusTopic: g.focusTopic,
        ownerUsername: g.owner.username,
        membersCount: g._count.members,
        maxMembers: g.maxMembers,
        isMember: req.user ? g.members.some((m) => m.userId === req.user!.userId) : false,
      })),
    });
  })
);

router.post(
  '/posts',
  requireAuth,
  validateBody(createPostSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = req.body as z.infer<typeof createPostSchema>;
    if (body.category === 'ANNOUNCEMENT' && req.user!.role !== 'ADMIN') {
      throw new AppError('Only admins can publish official announcements', 403, 'FORBIDDEN');
    }

    const post = await prisma.communityPost.create({
      data: {
        authorId: req.user!.userId,
        contestId: body.contestId || null,
        category: body.category,
        title: body.title,
        content: body.content,
        tags: body.tags,
      },
      include: {
        author: { select: { username: true, profile: { select: { displayName: true, rank: true } } } },
        comments: true,
      },
    });

    res.status(201).json({ post });
  })
);

router.post(
  '/posts/:id/comments',
  requireAuth,
  validateBody(z.object({ content: z.string().min(2).max(1500) })),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    const { content } = req.body as { content: string };

    const post = await prisma.communityPost.findUnique({ where: { id } });
    if (!post) throw new AppError('Community post not found', 404, 'NOT_FOUND');

    const comment = await prisma.comment.create({
      data: {
        authorId: req.user!.userId,
        communityPostId: id,
        content,
      },
      include: { author: { select: { username: true } } },
    });

    res.status(201).json({ comment });
  })
);

router.post(
  '/groups',
  requireAuth,
  validateBody(createGroupSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = req.body as z.infer<typeof createGroupSchema>;
    const slug = `${body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36).slice(-4)}`;

    const group = await prisma.$transaction(async (tx) => {
      const created = await tx.studyGroup.create({
        data: {
          name: body.name,
          slug,
          description: body.description,
          focusTopic: body.focusTopic,
          ownerId: req.user!.userId,
        },
      });
      await tx.studyGroupMember.create({
        data: { studyGroupId: created.id, userId: req.user!.userId },
      });
      return created;
    });

    res.status(201).json({ group });
  })
);

router.post(
  '/groups/:id/join',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    const userId = req.user!.userId;

    const group = await prisma.studyGroup.findUnique({
      where: { id },
      include: { _count: { select: { members: true } } },
    });
    if (!group) throw new AppError('Study group not found', 404, 'NOT_FOUND');

    const existing = await prisma.studyGroupMember.findUnique({
      where: { studyGroupId_userId: { studyGroupId: id, userId } },
    });

    if (existing) {
      await prisma.studyGroupMember.delete({ where: { id: existing.id } });
      res.json({ joined: false });
      return;
    }

    if (group._count.members >= group.maxMembers) {
      throw new AppError('Study group is full', 400, 'GROUP_FULL');
    }

    await prisma.studyGroupMember.create({ data: { studyGroupId: id, userId } });
    res.json({ joined: true });
  })
);

router.post(
  '/report',
  requireAuth,
  validateBody(reportSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = req.body as z.infer<typeof reportSchema>;
    if (!body.solutionPostId && !body.communityPostId) {
      throw new AppError('Specify a post to report', 400, 'BAD_REQUEST');
    }

    const report = await prisma.contentReport.create({
      data: {
        reporterId: req.user!.userId,
        solutionPostId: body.solutionPostId || null,
        communityPostId: body.communityPostId || null,
        reason: body.reason,
      },
    });
    res.status(201).json({ report });
  })
);

export default router;
