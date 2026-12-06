import React from 'react';
import { cn, RANK_META, DIFFICULTY_META } from '@/lib/utils';
import { Crown } from 'lucide-react';

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-cosmic-border bg-cosmic-surface p-5 shadow-sm transition-colors',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function Badge({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border border-cosmic-border bg-cosmic-surface-2 px-2.5 py-0.5 text-xs font-medium text-cosmic-text',
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function RankBadge({ rank }: { rank: string }) {
  const meta = RANK_META[rank] || RANK_META.BRONZE;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold font-mono',
        meta.bg,
        meta.border
      )}
      style={{ color: meta.color }}
    >
      <Crown className="w-3 h-3" />
      {meta.label}
    </span>
  );
}

export function DifficultyBadge({ difficulty }: { difficulty: string }) {
  const meta = DIFFICULTY_META[difficulty] || DIFFICULTY_META.EASY;
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        meta.className
      )}
    >
      {meta.label}
    </span>
  );
}

export function XPBar({
  level,
  xpIntoLevel,
  xpForNextLevel,
  progressPct,
}: {
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  progressPct: number;
}) {
  return (
    <div className="w-full space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-mono font-semibold text-cosmic-purple">LVL {level}</span>
        <span className="font-mono text-cosmic-muted">
          {xpIntoLevel} / {xpForNextLevel} XP ({progressPct}%)
        </span>
      </div>
      <div className="h-2.5 w-full rounded-full bg-cosmic-surface-2 overflow-hidden border border-cosmic-border">
        <div
          className="h-full rounded-full bg-gradient-to-r from-cosmic-purple via-cosmic-cyan to-cosmic-gold transition-all duration-700"
          style={{ width: `${Math.max(4, progressPct)}%` }}
        />
      </div>
    </div>
  );
}
