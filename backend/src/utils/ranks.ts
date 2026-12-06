import { RankTier } from '@prisma/client';

export interface RankThreshold {
  tier: RankTier;
  minXp: number;
  label: string;
  color: string;
}

export const RANK_THRESHOLDS: RankThreshold[] = [
  { tier: 'BRONZE', minXp: 0, label: 'Bronze', color: '#CD7F32' },
  { tier: 'SILVER', minXp: 500, label: 'Silver', color: '#C0C8E0' },
  { tier: 'GOLD', minXp: 1500, label: 'Gold', color: '#FFC857' },
  { tier: 'PLATINUM', minXp: 3500, label: 'Platinum', color: '#39D5FF' },
  { tier: 'DIAMOND', minXp: 7000, label: 'Diamond', color: '#78E2FF' },
  { tier: 'MASTER', minXp: 12000, label: 'Master', color: '#9B5CFF' },
  { tier: 'GRANDMASTER', minXp: 20000, label: 'Grandmaster', color: '#FF6B81' },
];

export function calculateRank(xp: number): RankTier {
  let current: RankTier = 'BRONZE';
  for (const item of RANK_THRESHOLDS) {
    if (xp >= item.minXp) {
      current = item.tier;
    }
  }
  return current;
}

/**
 * Progressive RPG level curve:
 * Level 1 starts at 0 XP.
 * Required XP for level L -> L+1 scales smoothly (100 * L + 25 * (L - 1)).
 */
export function calculateLevelInfo(totalXp: number) {
  let level = 1;
  let xpFloor = 0;
  let step = 120;

  while (totalXp >= xpFloor + step) {
    xpFloor += step;
    level += 1;
    step = 120 + (level - 1) * 45;
  }

  const xpIntoLevel = totalXp - xpFloor;
  const xpForNextLevel = step;
  const progressPct = Math.min(100, Math.round((xpIntoLevel / xpForNextLevel) * 100));

  return {
    level,
    xpIntoLevel,
    xpForNextLevel,
    progressPct,
    nextLevelTotalXp: xpFloor + step,
  };
}
