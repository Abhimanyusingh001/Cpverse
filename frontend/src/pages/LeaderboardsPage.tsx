import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Trophy } from 'lucide-react';
import { api } from '@/lib/api';
import { Card, Badge, RankBadge } from '@/components/ui/Card';
import { formatNumber } from '@/lib/utils';

interface LeaderboardEntry {
  position: number;
  username: string;
  displayName: string;
  rank: string;
  level: number;
  xp: number;
  weeklyXp: number;
  monthlyXp: number;
  problemsSolved: number;
  contestPoints: number;
  editorialCount: number;
  badgesCount: number;
  isDemo: boolean;
}

const TABS = [
  { key: 'global', label: 'Global XP' },
  { key: 'weekly', label: 'Weekly XP' },
  { key: 'monthly', label: 'Monthly XP' },
  { key: 'contest', label: 'Contest Points' },
  { key: 'editorial', label: 'Editorial Contributors' },
] as const;

export function LeaderboardsPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('global');

  const { data, isLoading } = useQuery({
    queryKey: ['leaderboard', tab],
    queryFn: async () =>
      (await api.get<{ entries: LeaderboardEntry[] }>('/leaderboards', { params: { type: tab } })).data,
  });

  const entries = data?.entries ?? [];

  return (
    <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-6">
      <div>
        <span className="text-xs font-mono uppercase tracking-wider text-cosmic-cyan">
          Backend-Calculated Rankings
        </span>
        <h1 className="font-display text-3xl font-bold text-cosmic-text mt-1 flex items-center gap-2">
          <BarChart3 className="w-7 h-7 text-cosmic-cyan" /> CPVERSE Leaderboards
        </h1>
        <p className="text-sm text-cosmic-muted mt-1">
          Seeded demo profiles are clearly labeled [DEMO] alongside real registered accounts.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              tab === t.key
                ? 'border-cosmic-cyan bg-cosmic-cyan/15 text-cosmic-cyan'
                : 'border-cosmic-border bg-cosmic-surface text-cosmic-muted hover:text-cosmic-text'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg border border-cosmic-border bg-cosmic-surface">
        {isLoading ? (
          <div className="py-10 text-center text-sm font-mono text-cosmic-muted">Calculating standings...</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-cosmic-border text-left text-xs font-mono text-cosmic-muted">
                <th className="py-2.5 pr-4">Rank</th>
                <th className="py-2.5 pr-4">Competitor</th>
                <th className="py-2.5 pr-4">Tier</th>
                <th className="py-2.5 pr-4">Level</th>
                <th className="py-2.5 pr-4">XP</th>
                <th className="py-2.5 pr-4">Solved</th>
                <th className="py-2.5 pr-4">Contest Pts</th>
                <th className="py-2.5 pr-4">Editorials</th>
                <th className="py-2.5">Badges</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((row) => (
                <tr key={row.username} className="border-b border-cosmic-border/60 hover:bg-cosmic-surface-2/50">
                  <td className="py-3 pr-4 font-mono font-bold text-cosmic-gold">
                    {row.position <= 3 ? (
                      <span className="inline-flex items-center gap-1">
                        <Trophy className="w-3.5 h-3.5" /> #{row.position}
                      </span>
                    ) : (
                      `#${row.position}`
                    )}
                  </td>
                  <td className="py-3 pr-4">
                    <Link to={`/u/${row.username}`} className="flex items-center gap-2 hover:text-cosmic-cyan">
                      <span className="font-semibold text-cosmic-text">{row.displayName}</span>
                      <span className="text-xs font-mono text-cosmic-muted">@{row.username}</span>
                      {row.isDemo && (
                        <Badge className="text-[10px] font-mono text-cosmic-purple">DEMO</Badge>
                      )}
                    </Link>
                  </td>
                  <td className="py-3 pr-4">
                    <RankBadge rank={row.rank} />
                  </td>
                  <td className="py-3 pr-4 font-mono text-cosmic-purple">L{row.level}</td>
                  <td className="py-3 pr-4 font-mono font-semibold text-cosmic-cyan">
                    {formatNumber(
                      tab === 'weekly' ? row.weeklyXp : tab === 'monthly' ? row.monthlyXp : row.xp
                    )}
                  </td>
                  <td className="py-3 pr-4 font-mono text-cosmic-emerald">{row.problemsSolved}</td>
                  <td className="py-3 pr-4 font-mono text-cosmic-gold">{formatNumber(row.contestPoints)}</td>
                  <td className="py-3 pr-4 font-mono text-cosmic-text">{row.editorialCount}</td>
                  <td className="py-3 font-mono text-cosmic-muted">{row.badgesCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
