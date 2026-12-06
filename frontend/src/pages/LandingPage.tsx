import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CalendarDays, ChevronRight, Clock3, Trophy } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Card';

interface PublicOverview {
  stats: { usersCount: number; problemsCount: number; topicsCount: number; contestsCount: number; solutionsCount: number };
  leaderboardPreview: Array<{ position: number; username: string; displayName: string; xp: number; rank: string; problemsSolved: number; isDemo: boolean }>;
  featuredContests: Array<{ id: string; slug: string; title: string; status: string; durationMinutes: number; xpRewardPool: number; isDemo: boolean; _count: { problems: number; participants: number } }>;
  featuredSolutions: Array<{ id: string; title: string; problemTitle: string; platform: string; difficulty: string; timeComplexity: string; upvotesCount: number; isDemo: boolean; author: { username: string } }>;
}

export function LandingPage() {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ['public-overview'],
    queryFn: async () => (await api.get<PublicOverview>('/public/overview')).data,
  });

  return (
    <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 py-6">
      <div className="mb-5 flex items-end justify-between border-b border-cosmic-border pb-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-cosmic-muted">CPVerse</div>
          <h1 className="mt-1 text-2xl font-semibold text-cosmic-text">Practice dashboard</h1>
        </div>
        <div className="flex gap-2">
          <Link to="/problems"><Button size="sm" variant="outline">Browse problems</Button></Link>
          <Link to={user ? '/ide' : '/signup'}><Button size="sm">Open IDE</Button></Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <main className="lg:col-span-8 space-y-5">
          <section className="border border-cosmic-border rounded-lg bg-cosmic-surface">
            <div className="flex items-center justify-between border-b border-cosmic-border px-4 py-3">
              <h2 className="text-sm font-semibold text-cosmic-text">Problem of the day</h2>
              <span className="text-xs font-mono text-cosmic-muted">Daily</span>
            </div>
            <div className="grid sm:grid-cols-[1fr_auto] items-center gap-4 px-4 py-5">
              <div>
                <div className="mb-2 flex items-center gap-2">
                  <Badge className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">Medium</Badge>
                  <Badge>Greedy</Badge>
                  <Badge>Binary Search</Badge>
                </div>
                <Link to="/problems" className="text-lg font-semibold text-cosmic-text hover:text-cosmic-purple">
                  Choose your next challenge
                </Link>
                <p className="mt-1 text-sm text-cosmic-muted">Continue from the curated problemset. Filter by topic, difficulty, platform, and solved status.</p>
              </div>
              <Link to="/problems"><Button size="sm">Solve problem <ArrowRight className="h-3.5 w-3.5" /></Button></Link>
            </div>
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-cosmic-text">Upcoming contests</h2>
              <Link to="/contests" className="text-xs text-cosmic-purple hover:underline">View all</Link>
            </div>
            <div className="overflow-hidden border border-cosmic-border rounded-lg bg-cosmic-surface">
              {(data?.featuredContests ?? []).map((contest) => (
                <Link key={contest.id} to={`/contests/${contest.id}`} className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-cosmic-border px-4 py-3 last:border-0 hover:bg-cosmic-surface-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-cosmic-text">{contest.title}</span>
                      {contest.isDemo && <Badge className="text-[10px]">DEMO</Badge>}
                    </div>
                    <div className="mt-1 flex items-center gap-3 text-xs text-cosmic-muted">
                      <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" /> Scheduled</span>
                      <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" /> {contest.durationMinutes} min</span>
                      <span>{contest._count.problems} problems</span>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-cosmic-muted" />
                </Link>
              ))}
              {!data?.featuredContests?.length && <div className="px-4 py-6 text-sm text-cosmic-muted">No contests scheduled.</div>}
            </div>
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-cosmic-text">Featured problems</h2>
              <Link to="/problems" className="text-xs text-cosmic-purple hover:underline">Problemset</Link>
            </div>
            <div className="overflow-hidden border border-cosmic-border rounded-lg bg-cosmic-surface">
              {['Array transitions', 'Shortest path in a weighted graph', 'Range minimum query'].map((title, index) => (
                <Link key={title} to="/problems" className="grid grid-cols-[44px_1fr_90px] items-center border-b border-cosmic-border px-3 py-2.5 last:border-0 hover:bg-cosmic-surface-2">
                  <span className="font-mono text-xs text-cosmic-muted">{String(index + 1).padStart(2, '0')}</span>
                  <span className="text-sm text-cosmic-text">{title}</span>
                  <span className={`text-right text-xs font-mono ${index === 0 ? 'text-emerald-600' : index === 1 ? 'text-orange-600' : 'text-red-600'}`}>
                    {index === 0 ? 'Easy' : index === 1 ? 'Medium' : 'Hard'}
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-cosmic-text">Community activity</h2>
              <Link to="/solutions" className="text-xs text-cosmic-purple hover:underline">Solutions</Link>
            </div>
            <div className="divide-y divide-cosmic-border border border-cosmic-border rounded-lg bg-cosmic-surface">
              {(data?.featuredSolutions ?? []).map((solution) => (
                <Link key={solution.id} to={`/solutions/${solution.id}`} className="flex items-center justify-between px-4 py-3 hover:bg-cosmic-surface-2">
                  <div>
                    <div className="text-sm font-medium text-cosmic-text">{solution.title}</div>
                    <div className="mt-1 text-xs text-cosmic-muted">{solution.problemTitle} • @{solution.author.username}</div>
                  </div>
                  <span className="text-xs font-mono text-cosmic-muted">{solution.upvotesCount} votes</span>
                </Link>
              ))}
              {!data?.featuredSolutions?.length && <div className="px-4 py-6 text-sm text-cosmic-muted">No recent editorial activity.</div>}
            </div>
          </section>
        </main>

        <aside className="lg:col-span-4 space-y-5">
          <section className="border border-cosmic-border rounded-lg bg-cosmic-surface">
            <div className="flex items-center justify-between border-b border-cosmic-border px-4 py-3">
              <h2 className="text-sm font-semibold text-cosmic-text">Global leaderboard</h2>
              <Link to="/leaderboards" className="text-xs text-cosmic-purple">Full ranking</Link>
            </div>
            <div className="divide-y divide-cosmic-border">
              {(data?.leaderboardPreview ?? []).slice(0, 8).map((row) => (
                <Link key={row.username} to={`/u/${row.username}`} className="grid grid-cols-[30px_1fr_auto] items-center px-4 py-2.5 hover:bg-cosmic-surface-2">
                  <span className="font-mono text-xs text-cosmic-muted">#{row.position}</span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-cosmic-text">{row.displayName}</div>
                    <div className="text-xs text-cosmic-muted">@{row.username}</div>
                  </div>
                  <span className="text-right text-xs font-mono text-cosmic-text">{row.xp.toLocaleString()}</span>
                </Link>
              ))}
            </div>
          </section>

          <section className="border border-cosmic-border rounded-lg bg-cosmic-surface p-4">
            <h2 className="text-sm font-semibold text-cosmic-text">Platform statistics</h2>
            <div className="mt-3 grid grid-cols-2 divide-x divide-cosmic-border">
              <div className="pr-4"><div className="text-xl font-semibold text-cosmic-text">{data?.stats.problemsCount ?? 0}</div><div className="text-xs text-cosmic-muted">Problems</div></div>
              <div className="pl-4"><div className="text-xl font-semibold text-cosmic-text">{data?.stats.usersCount ?? 0}</div><div className="text-xs text-cosmic-muted">Users</div></div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
