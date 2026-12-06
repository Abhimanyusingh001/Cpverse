import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../utils/errors';

const router = Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const type = String(req.query.type || 'global');

    let orderBy: Prisma.UserProfileOrderByWithRelationInput[] = [{ xp: 'desc' }];
    if (type === 'weekly') orderBy = [{ weeklyXp: 'desc' }, { xp: 'desc' }];
    if (type === 'monthly') orderBy = [{ monthlyXp: 'desc' }, { xp: 'desc' }];
    if (type === 'contest') orderBy = [{ contestPoints: 'desc' }, { xp: 'desc' }];
    if (type === 'editorial') orderBy = [{ editorialCount: 'desc' }, { xp: 'desc' }];

    const rows = await prisma.userProfile.findMany({
      orderBy,
      take: 50,
      include: {
        user: {
          select: {
            username: true,
            _count: { select: { achievements: true } },
          },
        },
      },
    });

    res.json({
      type,
      entries: rows.map((p, idx) => ({
        position: idx + 1,
        username: p.user.username,
        displayName: p.displayName,
        avatarUrl: p.avatarUrl,
        rank: p.rank,
        level: p.level,
        xp: p.xp,
        weeklyXp: p.weeklyXp,
        monthlyXp: p.monthlyXp,
        problemsSolved: p.problemsSolved,
        contestPoints: p.contestPoints,
        editorialCount: p.editorialCount,
        badgesCount: p.user._count.achievements,
        isDemo: p.isDemo,
      })),
    });
  })
);

export default router;
