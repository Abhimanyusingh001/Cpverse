import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/errors';
import { advanceQuests, awardXP, evaluateAchievements, getTodayKey } from '../services/xp.service';

const router = Router();

const completeArenaSchema = z.object({
  game: z.enum(['BINARY_SEARCH', 'GRAPH_QUEST', 'DP_DUNGEON', 'SORTING_ARENA']),
  score: z.coerce.number().int().min(10).max(1000),
  details: z.string().max(200).optional(),
});

router.post(
  '/complete',
  requireAuth,
  validateBody(completeArenaSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const { game, score, details } = req.body as z.infer<typeof completeArenaSchema>;
    const userId = req.user!.userId;
    const todayKey = getTodayKey();
    const dailyCapKey = `${game}_${todayKey}`;

    const xpAmount = Math.min(50, Math.max(15, Math.round(score / 10)));

    const result = await prisma.$transaction(async (tx) => {
      const existingDaily = await tx.xPTransaction.findFirst({
        where: { userId, sourceType: 'ARENA', sourceId: dailyCapKey },
      });

      let xpAwarded = 0;
      if (!existingDaily) {
        const xpRes = await awardXP(tx, {
          userId,
          amount: xpAmount,
          sourceType: 'ARENA',
          sourceId: dailyCapKey,
          description: `Algorithm Arena victory: ${game}${details ? ` (${details})` : ''}`,
          preventDuplicate: true,
        });
        xpAwarded = xpRes.awarded;
      }

      await advanceQuests(tx, userId, 'ARENA_GAME', 1);
      return { xpAwarded, alreadyClaimedToday: Boolean(existingDaily) };
    });

    const newlyUnlocked = await evaluateAchievements(userId);
    res.json({ ...result, newlyUnlockedAchievements: newlyUnlocked });
  })
);

export default router;
