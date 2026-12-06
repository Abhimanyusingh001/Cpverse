import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import {
  Flame,
  Sparkles,
  Trophy,
  Code2,
  Compass,
  BookOpen,
  CheckCircle2,
  ArrowRight,
  Award,
  Zap,
  Clock,
} from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Card, Badge, RankBadge, DifficultyBadge, XPBar } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { formatNumber } from '@/lib/utils';

interface DashboardPayload {
  profile: {
    username: string;
    displayName: string;
    xp: number;
    level: number;
    rank: string;
    problemsSolved: number;
    contestsParticipated: number;
    currentStreak: number;
    maxStreak: number;
    editorialCount: number;
    levelInfo: {
      level: number;
      xpIntoLevel: number;
      xpForNextLevel: number;
      progressPct: number;
    };
  };
  quests: Array<{
    id: string;
    code: string;
    title: string;
    description: string;
    frequency: string;
    targetCount: number;
    xpReward: number;
    progress: number;
    completed: boolean;
    claimed: boolean;
  }>;
  weeklyProgress: Array<{ date: string; xp: number; problems: number }>;
  recentSubmissions: Array<{
    id: string;
    language: string;
    verdict: string;
    createdAt: string;
    problem: { slug: string; title: string; difficulty: string; platform: string };
  }>;
  recommendedProblems: Array<{
    id: string;
    slug: string;
    title: string;
    platform: string;
    difficulty: string;
    xpReward: number;
    isOwned: boolean;
  }>;
  upcomingContests: Array<{
    id: string;
    title: string;
    status: string;
    startTime: string;
    durationMinutes: number;
    _count: { problems: number; participants: number };
  }>;
  leaderboardPreview: Array<{
    position: number;
    username: string;
    displayName: string;
    xp: number;
    level: number;
    rank: string;
    isDemo: boolean;
  }>;
  recentPosts: Array<{
    id: string;
    title: string;
    problemTitle: string;
    upvotesCount: number;
    author: { username: string };
  }>;
  achievements: Array<{
    id: string;
    title: string;
    description: string;
    tier: string;
    xpBonus: number;
  }>;
  topicMastery: Array<{
    category: string;
    completed: number;
    total: number;
    pct: number;
  }>;
}

export function DashboardPage() {
  const { refreshUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => (await api.get<DashboardPayload>('/dashboard')).data,
  });

  const claimMutation = useMutation({
    mutationFn: async (questId: string) => (await api.post(`/quests/${questId}/claim`)).data,
    onSuccess: async (res: { xpAwarded?: number }) => {
      toast({
        title: `Quest Claimed! +${res.xpAwarded ?? 0} XP`,
        tone: 'success',
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        refreshUser(),
      ]);
    },
    onError: (err) => {
      toast({ title: 'Could not claim quest', description: getApiErrorMessage(err), tone: 'error' });
    },
  });

  if (isLoading || !data) {
    return (
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="h-28 animate-pulse bg-cosmic-surface/60" />
          ))}
        </div>
      </div>
    );
  }

  const p = data.profile;

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
      {/* Command Header */}
      <Card className="p-6 border-cosmic-purple/30">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-mono uppercase tracking-wider text-cosmic-cyan">
                Command Center
              </span>
              <RankBadge rank={p.rank} />
              <Badge className="text-cosmic-coral border-cosmic-coral/35 bg-cosmic-coral/10 font-mono">
                <Flame className="w-3.5 h-3.5" /> {p.currentStreak} Day Streak
              </Badge>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-cosmic-text">
              Welcome back, {p.displayName}
            </h1>
            <div className="max-w-lg pt-1">
              <XPBar
                level={p.levelInfo.level}
                xpIntoLevel={p.levelInfo.xpIntoLevel}
                xpForNextLevel={p.levelInfo.xpForNextLevel}
                progressPct={p.levelInfo.progressPct}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
            <div className="rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-4 py-3 text-center">
              <div className="font-mono text-lg font-bold text-cosmic-purple">{formatNumber(p.xp)}</div>
              <div className="text-[11px] text-cosmic-muted">Total XP</div>
            </div>
            <div className="rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-4 py-3 text-center">
              <div className="font-mono text-lg font-bold text-cosmic-emerald">{p.problemsSolved}</div>
              <div className="text-[11px] text-cosmic-muted">Solved</div>
            </div>
            <div className="rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-4 py-3 text-center">
              <div className="font-mono text-lg font-bold text-cosmic-gold">{p.contestsParticipated}</div>
              <div className="text-[11px] text-cosmic-muted">Contests</div>
            </div>
            <div className="rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-4 py-3 text-center">
              <div className="font-mono text-lg font-bold text-cosmic-cyan">{p.maxStreak}d</div>
              <div className="text-[11px] text-cosmic-muted">Best Streak</div>
            </div>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-cosmic-border flex flex-wrap gap-2.5">
          <Link to="/dsa-universe">
            <Button size="sm" variant="primary">
              <Compass className="w-4 h-4" /> Continue DSA Map
            </Button>
          </Link>
          <Link to="/problems">
            <Button size="sm" variant="outline">
              <Code2 className="w-4 h-4 text-cosmic-cyan" /> Solve Problems
            </Button>
          </Link>
          <Link to="/contests">
            <Button size="sm" variant="outline">
              <Trophy className="w-4 h-4 text-cosmic-gold" /> Virtual Contests
            </Button>
          </Link>
          <Link to="/arena">
            <Button size="sm" variant="outline">
              <Zap className="w-4 h-4 text-cosmic-coral" /> Algorithm Arena
            </Button>
          </Link>
          <Link to={`/u/${p.username}`}>
            <Button size="sm" variant="ghost">
              View Public Profile <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      </Card>

      {/* Main Grid: Weekly Chart + Quests */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-semibold text-lg text-cosmic-text">Weekly XP Telemetry</h2>
              <p className="text-xs text-cosmic-muted">Last 7 days of XP earned across problems, DSA, and contests</p>
            </div>
            <Badge className="font-mono text-cosmic-cyan">7-Day Orbit</Badge>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.weeklyProgress}>
                <defs>
                  <linearGradient id="xpFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#9B5CFF" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#39D5FF" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#A4AAC4" fontSize={11} />
                <YAxis stroke="#A4AAC4" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#11162A',
                    borderColor: 'rgba(164,170,196,0.2)',
                    borderRadius: '12px',
                    color: '#F4F5FF',
                  }}
                />
                <Area type="monotone" dataKey="xp" stroke="#39D5FF" strokeWidth={2} fill="url(#xpFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg text-cosmic-text flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cosmic-gold" /> Active Quests
            </h2>
            <Link to="/quests" className="text-xs text-cosmic-cyan hover:underline">
              All Quests
            </Link>
          </div>
          <div className="space-y-3">
            {data.quests.slice(0, 4).map((q) => {
              const pct = Math.min(100, Math.round((q.progress / q.targetCount) * 100));
              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-cosmic-border bg-cosmic-surface-2 p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-cosmic-text">{q.title}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cosmic-purple/15 text-cosmic-purple">
                          {q.frequency}
                        </span>
                      </div>
                      <p className="text-xs text-cosmic-muted mt-0.5">{q.description}</p>
                    </div>
                    <span className="text-xs font-mono font-semibold text-cosmic-gold shrink-0">
                      +{q.xpReward} XP
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex-1 h-1.5 rounded-full bg-cosmic-bg overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cosmic-purple to-cosmic-cyan"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-mono text-cosmic-muted">
                      {q.progress}/{q.targetCount}
                    </span>
                    {q.completed && !q.claimed && (
                      <Button
                        size="sm"
                        variant="gold"
                        onClick={() => claimMutation.mutate(q.id)}
                        disabled={claimMutation.isPending}
                      >
                        Claim
                      </Button>
                    )}
                    {q.claimed && (
                      <span className="text-[11px] font-mono text-cosmic-emerald inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Claimed
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Topic Mastery + Recommended Problems + Contests */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg text-cosmic-text">DSA Topic Mastery</h2>
            <Link to="/dsa-universe" className="text-xs text-cosmic-cyan hover:underline">
              Open Map
            </Link>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.topicMastery} layout="vertical" margin={{ left: 10 }}>
                <XAxis type="number" domain={[0, 100]} stroke="#A4AAC4" fontSize={11} />
                <YAxis type="category" dataKey="category" stroke="#A4AAC4" fontSize={10} width={110} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#11162A',
                    borderColor: 'rgba(164,170,196,0.2)',
                    borderRadius: '12px',
                    color: '#F4F5FF',
                  }}
                />
                <Bar dataKey="pct" fill="#9B5CFF" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-4 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg text-cosmic-text">Recommended Next</h2>
            <Link to="/problems" className="text-xs text-cosmic-cyan hover:underline">
              Explore All
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.recommendedProblems.map((prob) => (
              <Link
                key={prob.id}
                to={`/problems/${prob.slug}`}
                className="flex items-center justify-between gap-2 rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-3.5 py-2.5 hover:border-cosmic-cyan/40 transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-cosmic-text truncate">{prob.title}</div>
                  <div className="text-[11px] font-mono text-cosmic-muted">
                    {prob.platform} • +{prob.xpReward} XP
                  </div>
                </div>
                <DifficultyBadge difficulty={prob.difficulty} />
              </Link>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-3 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg text-cosmic-text">Contests</h2>
            <Link to="/contests" className="text-xs text-cosmic-cyan hover:underline">
              Schedule
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.upcomingContests.map((c) => (
              <Link
                key={c.id}
                to={`/contests/${c.id}`}
                className="block rounded-xl border border-cosmic-border bg-cosmic-surface-2 p-3 hover:border-cosmic-gold/40 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-cosmic-gold">{c.status}</span>
                  <span className="text-[11px] font-mono text-cosmic-muted inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {c.durationMinutes}m
                  </span>
                </div>
                <div className="text-sm font-medium text-cosmic-text mt-1 line-clamp-2">{c.title}</div>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      {/* Submissions, Community Posts, Leaderboard & Achievements */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5 space-y-3">
          <h3 className="font-display font-semibold text-base text-cosmic-text">Recent Submissions</h3>
          {data.recentSubmissions.length === 0 ? (
            <p className="text-xs text-cosmic-muted py-4">
              No submissions yet. Open a CPVERSE problem in the IDE to run & submit code!
            </p>
          ) : (
            <div className="space-y-2">
              {data.recentSubmissions.map((s) => (
                <Link
                  key={s.id}
                  to={`/problems/${s.problem.slug}`}
                  className="flex items-center justify-between rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-3 py-2 text-xs"
                >
                  <span className="font-medium text-cosmic-text truncate">{s.problem.title}</span>
                  <span
                    className={`font-mono font-semibold ${
                      s.verdict === 'ACCEPTED' ? 'text-cosmic-emerald' : 'text-cosmic-coral'
                    }`}
                  >
                    {s.verdict}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-semibold text-base text-cosmic-text flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-cosmic-emerald" /> Recent Community Posts
            </h3>
            <Link to="/solutions" className="text-xs text-cosmic-cyan hover:underline">
              Hub
            </Link>
          </div>
          <div className="space-y-2">
            {data.recentPosts.map((post) => (
              <Link
                key={post.id}
                to={`/solutions/${post.id}`}
                className="block rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-3 py-2 hover:border-cosmic-cyan/40"
              >
                <div className="text-xs font-semibold text-cosmic-text line-clamp-1">{post.title}</div>
                <div className="text-[11px] font-mono text-cosmic-muted mt-0.5">
                  @{post.author.username} • ▲ {post.upvotesCount}
                </div>
              </Link>
            ))}
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-semibold text-base text-cosmic-text flex items-center gap-1.5">
              <Award className="w-4 h-4 text-cosmic-gold" /> Badges & Top Ranks
            </h3>
            <Link to="/leaderboards" className="text-xs text-cosmic-cyan hover:underline">
              Rankings
            </Link>
          </div>
          {data.achievements.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {data.achievements.map((a) => (
                <Badge key={a.id} className="text-cosmic-gold border-cosmic-gold/30 bg-cosmic-gold/10">
                  ★ {a.title}
                </Badge>
              ))}
            </div>
          )}
          <div className="space-y-1.5 pt-1">
            {data.leaderboardPreview.slice(0, 3).map((row) => (
              <Link
                key={row.username}
                to={`/u/${row.username}`}
                className="flex items-center justify-between text-xs rounded-lg bg-cosmic-surface-2 px-3 py-1.5"
              >
                <span className="font-mono text-cosmic-text">
                  #{row.position} @{row.username}
                </span>
                <span className="font-mono text-cosmic-cyan">{formatNumber(row.xp)} XP</span>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
