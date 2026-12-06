import React, { useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Flame,
  Trophy,
  Award,
  Edit3,
  UserPlus,
  UserCheck,
  ExternalLink,
  Calendar,
  Sparkles,
  X,
} from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Card, Badge, RankBadge, XPBar } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { formatNumber } from '@/lib/utils';

interface ProfilePayload {
  user: {
    id: string;
    username: string;
    role: string;
    createdAt: string;
    followersCount: number;
    followingCount: number;
    isFollowing: boolean;
    isOwnProfile: boolean;
    profile: {
      displayName: string;
      avatarUrl: string | null;
      bio: string;
      country: string | null;
      codeforcesHandle: string | null;
      leetcodeHandle: string | null;
      codechefHandle: string | null;
      atcoderHandle: string | null;
      githubHandle: string | null;
      websiteUrl: string | null;
      xp: number;
      level: number;
      rank: string;
      problemsSolved: number;
      contestsParticipated: number;
      contestPoints: number;
      editorialCount: number;
      currentStreak: number;
      maxStreak: number;
      isDemo: boolean;
      levelInfo: {
        level: number;
        xpIntoLevel: number;
        xpForNextLevel: number;
        progressPct: number;
      };
    };
  };
  achievements: Array<{ id: string; title: string; description: string; tier: string; unlockedAt: string }>;
  heatmap: Array<{ dateKey: string; problemsCount: number; xpEarned: number; actionsCount: number }>;
  recentSubmissions: Array<{
    id: string;
    language: string;
    verdict: string;
    createdAt: string;
    problem: { slug: string; title: string; difficulty: string };
  }>;
  recentXp: Array<{ id: string; amount: number; sourceType: string; description: string; createdAt: string }>;
  contestHistory: Array<{
    id: string;
    verifiedScore: number;
    penaltyMinutes: number;
    contest: { id: string; title: string; status: string };
  }>;
  topicMastery: Array<{ category: string; completed: number; total: number; pct: number }>;
  recentSolutions: Array<{ id: string; title: string; problemTitle: string; upvotesCount: number }>;
}

export function ProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { user: currentUser, refreshUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['profile', username],
    queryFn: async () => (await api.get<ProfilePayload>(`/users/${username}`)).data,
    enabled: Boolean(username),
  });

  const [formState, setFormState] = useState({
    displayName: '',
    bio: '',
    country: '',
    codeforcesHandle: '',
    leetcodeHandle: '',
    codechefHandle: '',
    atcoderHandle: '',
    githubHandle: '',
    websiteUrl: '',
  });

  function openEditModal() {
    if (!data) return;
    const p = data.user.profile;
    setFormState({
      displayName: p.displayName,
      bio: p.bio,
      country: p.country || '',
      codeforcesHandle: p.codeforcesHandle || '',
      leetcodeHandle: p.leetcodeHandle || '',
      codechefHandle: p.codechefHandle || '',
      atcoderHandle: p.atcoderHandle || '',
      githubHandle: p.githubHandle || '',
      websiteUrl: p.websiteUrl || '',
    });
    setEditing(true);
  }

  const updateMutation = useMutation({
    mutationFn: async () => (await api.patch('/users/me/profile', formState)).data,
    onSuccess: async () => {
      toast({ title: 'Profile updated', tone: 'success' });
      setEditing(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['profile', username] }),
        refreshUser(),
      ]);
    },
    onError: (err) => {
      toast({ title: 'Failed to update profile', description: getApiErrorMessage(err), tone: 'error' });
    },
  });

  const followMutation = useMutation({
    mutationFn: async () => (await api.post<{ following: boolean }>(`/users/${username}/follow`)).data,
    onSuccess: (res) => {
      toast({ title: res.following ? `Following @${username}` : `Unfollowed @${username}`, tone: 'info' });
      queryClient.invalidateQueries({ queryKey: ['profile', username] });
    },
  });

  // Build 120-day compact activity grid
  const calendarCells = useMemo(() => {
    const map = new Map((data?.heatmap ?? []).map((h) => [h.dateKey, h]));
    const cells: Array<{ key: string; xp: number; count: number }> = [];
    const now = new Date();
    for (let i = 119; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      const entry = map.get(key);
      cells.push({ key, xp: entry?.xpEarned ?? 0, count: entry?.actionsCount ?? 0 });
    }
    return cells;
  }, [data?.heatmap]);

  if (isLoading) {
    return (
      <div className="relative z-10 mx-auto max-w-6xl px-4 py-12 text-sm text-cosmic-muted font-mono">
        Loading player profile...
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="relative z-10 mx-auto max-w-3xl px-4 py-16">
        <Card className="p-8 text-center space-y-3">
          <h1 className="font-display text-2xl font-bold text-cosmic-text">Player Not Found</h1>
          <p className="text-sm text-cosmic-muted">No competitor exists with handle @{username}.</p>
          <Link to="/leaderboards">
            <Button variant="outline">Browse Leaderboards</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const { user, achievements, recentSubmissions, recentXp, contestHistory, topicMastery, recentSolutions } = data;
  const p = user.profile;

  const externalLinks = [
    p.codeforcesHandle && { label: 'Codeforces', url: `https://codeforces.com/profile/${p.codeforcesHandle}` },
    p.leetcodeHandle && { label: 'LeetCode', url: `https://leetcode.com/u/${p.leetcodeHandle}` },
    p.codechefHandle && { label: 'CodeChef', url: `https://www.codechef.com/users/${p.codechefHandle}` },
    p.atcoderHandle && { label: 'AtCoder', url: `https://atcoder.jp/users/${p.atcoderHandle}` },
    p.githubHandle && { label: 'GitHub', url: `https://github.com/${p.githubHandle}` },
    p.websiteUrl && { label: 'Website', url: p.websiteUrl },
  ].filter(Boolean) as Array<{ label: string; url: string }>;

  return (
    <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-6">
      {/* Header Card */}
      <Card className="p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-cosmic-purple to-cosmic-cyan flex items-center justify-center text-2xl font-display font-bold text-white shrink-0 shadow-glow-purple">
              {p.displayName.slice(0, 2).toUpperCase()}
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-cosmic-text">{p.displayName}</h1>
                <RankBadge rank={p.rank} />
                {p.isDemo && (
                  <Badge className="text-cosmic-purple border-cosmic-purple/30 bg-cosmic-purple/10 font-mono">
                    DEMO PROFILE
                  </Badge>
                )}
              </div>
              <div className="text-sm font-mono text-cosmic-muted">
                @{user.username} • {user.followersCount} followers • {user.followingCount} following
              </div>
              <p className="text-sm text-cosmic-muted max-w-xl">{p.bio || 'No bio added yet.'}</p>

              {externalLinks.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {externalLinks.map((lnk) => (
                    <a
                      key={lnk.label}
                      href={lnk.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-cosmic-border bg-cosmic-surface-2 px-2.5 py-1 text-xs text-cosmic-cyan hover:border-cosmic-cyan/50"
                    >
                      {lnk.label} <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user.isOwnProfile ? (
              <Button variant="outline" onClick={openEditModal}>
                <Edit3 className="w-4 h-4" /> Edit Profile
              </Button>
            ) : (
              currentUser && (
                <Button
                  variant={user.isFollowing ? 'secondary' : 'primary'}
                  onClick={() => followMutation.mutate()}
                  disabled={followMutation.isPending}
                >
                  {user.isFollowing ? (
                    <>
                      <UserCheck className="w-4 h-4" /> Following
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" /> Follow
                    </>
                  )}
                </Button>
              )
            )}
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-cosmic-border grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5">
            <XPBar
              level={p.levelInfo.level}
              xpIntoLevel={p.levelInfo.xpIntoLevel}
              xpForNextLevel={p.levelInfo.xpForNextLevel}
              progressPct={p.levelInfo.progressPct}
            />
          </div>
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {[
              { label: 'Total XP', value: formatNumber(p.xp), color: 'text-cosmic-purple' },
              { label: 'Solved', value: p.problemsSolved, color: 'text-cosmic-emerald' },
              { label: 'Contests', value: p.contestsParticipated, color: 'text-cosmic-gold' },
              { label: 'Editorials', value: p.editorialCount, color: 'text-cosmic-cyan' },
              { label: 'Max Streak', value: `${p.maxStreak}d`, color: 'text-cosmic-coral' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-3 py-2 text-center">
                <div className={`font-mono font-bold text-base ${stat.color}`}>{stat.value}</div>
                <div className="text-[11px] text-cosmic-muted">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Activity Heatmap */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold text-base text-cosmic-text flex items-center gap-2">
            <Calendar className="w-4 h-4 text-cosmic-cyan" />
            Activity Heatmap (Last 120 Days)
          </h2>
          <div className="flex items-center gap-2 text-xs font-mono text-cosmic-muted">
            <Flame className="w-3.5 h-3.5 text-cosmic-coral" /> Current Streak: {p.currentStreak}d
          </div>
        </div>
        <div className="grid grid-cols-12 sm:grid-cols-24 md:grid-cols-30 gap-1.5">
          {calendarCells.map((cell) => {
            let bg = 'bg-cosmic-surface-2';
            if (cell.xp >= 200) bg = 'bg-cosmic-cyan';
            else if (cell.xp >= 100) bg = 'bg-cosmic-purple';
            else if (cell.xp > 0) bg = 'bg-cosmic-purple/45';
            return (
              <div
                key={cell.key}
                title={`${cell.key}: ${cell.xp} XP (${cell.count} actions)`}
                className={`h-3.5 rounded-[3px] border border-cosmic-border/50 ${bg}`}
              />
            );
          })}
        </div>
      </Card>

      {/* Mastery + Achievements + XP Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 p-5 space-y-4">
          <h2 className="font-display font-semibold text-base text-cosmic-text">DSA Topic Mastery</h2>
          <div className="space-y-3">
            {topicMastery.map((item) => (
              <div key={item.category} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-cosmic-text font-medium">{item.category}</span>
                  <span className="font-mono text-cosmic-muted">
                    {item.completed}/{item.total} ({item.pct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-cosmic-surface-2 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cosmic-purple to-cosmic-cyan"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-7 p-5 space-y-4">
          <h2 className="font-display font-semibold text-base text-cosmic-text flex items-center gap-2">
            <Award className="w-4 h-4 text-cosmic-gold" /> Achievement Badges
          </h2>
          {achievements.length === 0 ? (
            <p className="text-xs text-cosmic-muted">No badges unlocked yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {achievements.map((ach) => (
                <div
                  key={ach.id}
                  className="rounded-xl border border-cosmic-gold/30 bg-cosmic-gold/5 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-cosmic-gold">{ach.title}</span>
                    <span className="text-[10px] font-mono text-cosmic-muted">{ach.tier}</span>
                  </div>
                  <p className="text-xs text-cosmic-muted">{ach.description}</p>
                </div>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-cosmic-border space-y-2.5">
            <h3 className="font-display font-semibold text-sm text-cosmic-text flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-cosmic-purple" /> Recent XP Transactions
            </h3>
            {recentXp.length === 0 ? (
              <p className="text-xs text-cosmic-muted">No XP transactions logged yet.</p>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {recentXp.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between text-xs rounded-lg bg-cosmic-surface-2 px-3 py-2"
                  >
                    <span className="text-cosmic-text truncate">{tx.description}</span>
                    <span className="font-mono font-semibold text-cosmic-emerald shrink-0">
                      +{tx.amount} XP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Contest History + Submissions + Solutions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5 space-y-3">
          <h3 className="font-display font-semibold text-base text-cosmic-text flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-cosmic-gold" /> Contest History
          </h3>
          {contestHistory.length === 0 ? (
            <p className="text-xs text-cosmic-muted">No contests joined yet.</p>
          ) : (
            contestHistory.map((ch) => (
              <Link
                key={ch.id}
                to={`/contests/${ch.contest.id}`}
                className="flex items-center justify-between rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-3 py-2 text-xs"
              >
                <span className="text-cosmic-text truncate">{ch.contest.title}</span>
                <span className="font-mono text-cosmic-gold">{ch.verifiedScore} pts</span>
              </Link>
            ))
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <h3 className="font-display font-semibold text-base text-cosmic-text">Recent Submissions</h3>
          {recentSubmissions.length === 0 ? (
            <p className="text-xs text-cosmic-muted">No submissions recorded.</p>
          ) : (
            recentSubmissions.map((s) => (
              <Link
                key={s.id}
                to={`/problems/${s.problem.slug}`}
                className="flex items-center justify-between rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-3 py-2 text-xs"
              >
                <span className="text-cosmic-text truncate">{s.problem.title}</span>
                <span className={s.verdict === 'ACCEPTED' ? 'text-cosmic-emerald font-mono' : 'text-cosmic-coral font-mono'}>
                  {s.verdict}
                </span>
              </Link>
            ))
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <h3 className="font-display font-semibold text-base text-cosmic-text">Published Editorials</h3>
          {recentSolutions.length === 0 ? (
            <p className="text-xs text-cosmic-muted">No editorials published yet.</p>
          ) : (
            recentSolutions.map((sol) => (
              <Link
                key={sol.id}
                to={`/solutions/${sol.id}`}
                className="flex items-center justify-between rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-3 py-2 text-xs"
              >
                <span className="text-cosmic-text truncate">{sol.title}</span>
                <span className="font-mono text-cosmic-emerald">▲ {sol.upvotesCount}</span>
              </Link>
            ))
          )}
        </Card>
      </div>

      {/* Edit Profile Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-cosmic-text">Edit Competitor Profile</h2>
              <button onClick={() => setEditing(false)} className="text-cosmic-muted hover:text-cosmic-text">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-cosmic-muted">Display Name</label>
                <Input
                  value={formState.displayName}
                  onChange={(e) => setFormState({ ...formState, displayName: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs text-cosmic-muted">Bio</label>
                <Textarea
                  rows={3}
                  value={formState.bio}
                  onChange={(e) => setFormState({ ...formState, bio: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-cosmic-muted">Codeforces Handle</label>
                  <Input
                    value={formState.codeforcesHandle}
                    onChange={(e) => setFormState({ ...formState, codeforcesHandle: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs text-cosmic-muted">LeetCode Handle</label>
                  <Input
                    value={formState.leetcodeHandle}
                    onChange={(e) => setFormState({ ...formState, leetcodeHandle: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs text-cosmic-muted">AtCoder Handle</label>
                  <Input
                    value={formState.atcoderHandle}
                    onChange={(e) => setFormState({ ...formState, atcoderHandle: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs text-cosmic-muted">CodeChef Handle</label>
                  <Input
                    value={formState.codechefHandle}
                    onChange={(e) => setFormState({ ...formState, codechefHandle: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs text-cosmic-muted">GitHub Handle</label>
                  <Input
                    value={formState.githubHandle}
                    onChange={(e) => setFormState({ ...formState, githubHandle: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs text-cosmic-muted">Website URL</label>
                  <Input
                    value={formState.websiteUrl}
                    onChange={(e) => setFormState({ ...formState, websiteUrl: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button onClick={() => updateMutation.mutate()} disabled={updateMutation.isPending}>
                {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
