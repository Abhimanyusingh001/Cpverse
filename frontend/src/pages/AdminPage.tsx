import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck, Users, Code2, Compass, Trophy, Sparkles, Flag, Plus } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { Card, Badge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';

interface AdminOverview {
  users: Array<{
    id: string;
    email: string;
    username: string;
    role: 'USER' | 'MODERATOR' | 'ADMIN';
    isBanned: boolean;
    profile: { displayName: string; xp: number; rank: string; isDemo: boolean } | null;
  }>;
  problems: Array<{
    id: string;
    slug: string;
    title: string;
    platform: string;
    isOwned: boolean;
    difficulty: string;
    xpReward: number;
    _count: { testCases: number; submissions: number };
  }>;
  topics: Array<{ id: string; slug: string; title: string; category: string; difficulty: string; xpReward: number }>;
  contests: Array<{
    id: string;
    title: string;
    status: string;
    type: string;
    durationMinutes: number;
    _count: { participants: number; problems: number };
  }>;
  quests: Array<{ id: string; code: string; title: string; frequency: string; xpReward: number }>;
  achievements: Array<{ id: string; code: string; title: string; tier: string; xpBonus: number }>;
  reports: Array<{
    id: string;
    reason: string;
    status: string;
    reporter: { username: string };
    solutionPost: { id: string; title: string } | null;
    communityPost: { id: string; title: string } | null;
  }>;
}

export function AdminPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'users' | 'problems' | 'topics' | 'contests' | 'gamification' | 'reports'>('users');

  const [probForm, setProbForm] = useState({
    title: '',
    slug: '',
    difficulty: 'MEDIUM',
    tags: 'arrays',
    statement: '',
    sampleInput: '',
    sampleOutput: '',
    hiddenInput: '',
    hiddenOutput: '',
    xpReward: '100',
  });

  const [tcForm, setTcForm] = useState({
    problemId: '',
    input: '',
    expectedOutput: '',
    isHidden: true,
  });

  const [topicForm, setTopicForm] = useState({
    slug: '',
    title: '',
    category: 'Advanced Algorithms',
    summary: '',
    difficulty: 'HARD',
    xpReward: '150',
    easyExplanation: '',
    detailedConcept: '',
  });

  const [questForm, setQuestForm] = useState({
    code: '',
    title: '',
    description: '',
    frequency: 'DAILY',
    category: 'SOLVE_PROBLEMS',
    targetCount: '2',
    xpReward: '80',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: async () => (await api.get<AdminOverview>('/admin/overview')).data,
  });

  const userRoleMutation = useMutation({
    mutationFn: async ({ userId, role, isBanned }: { userId: string; role?: string; isBanned?: boolean }) =>
      (await api.patch(`/admin/users/${userId}`, { role, isBanned })).data,
    onSuccess: () => {
      toast({ title: 'User updated', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => toast({ title: 'Update failed', description: getApiErrorMessage(err), tone: 'error' }),
  });

  const createProblemMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post('/admin/problems', {
          ...probForm,
          tags: probForm.tags.split(',').map((t) => t.trim()).filter(Boolean),
          xpReward: Number(probForm.xpReward),
        })
      ).data,
    onSuccess: () => {
      toast({ title: 'CPVERSE problem created with test cases!', tone: 'success' });
      setProbForm({
        title: '',
        slug: '',
        difficulty: 'MEDIUM',
        tags: 'arrays',
        statement: '',
        sampleInput: '',
        sampleOutput: '',
        hiddenInput: '',
        hiddenOutput: '',
        xpReward: '100',
      });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => toast({ title: 'Failed', description: getApiErrorMessage(err), tone: 'error' }),
  });

  const addTestCaseMutation = useMutation({
    mutationFn: async () => (await api.post(`/admin/problems/${tcForm.problemId}/testcases`, tcForm)).data,
    onSuccess: () => {
      toast({ title: 'Test case added', tone: 'success' });
      setTcForm({ ...tcForm, input: '', expectedOutput: '' });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => toast({ title: 'Failed', description: getApiErrorMessage(err), tone: 'error' }),
  });

  const createTopicMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post('/topics', {
          slug: topicForm.slug,
          title: topicForm.title,
          category: topicForm.category,
          summary: topicForm.summary,
          difficulty: topicForm.difficulty,
          xpReward: Number(topicForm.xpReward),
          lesson: {
            title: `${topicForm.title} Essentials`,
            easyExplanation: topicForm.easyExplanation,
            detailedConcept: topicForm.detailedConcept,
            patterns: [],
          },
        })
      ).data,
    onSuccess: () => {
      toast({ title: 'DSA Topic & Lesson created!', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => toast({ title: 'Failed', description: getApiErrorMessage(err), tone: 'error' }),
  });

  const createQuestMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post('/admin/quests', {
          ...questForm,
          targetCount: Number(questForm.targetCount),
          xpReward: Number(questForm.xpReward),
        })
      ).data,
    onSuccess: () => {
      toast({ title: 'Quest created!', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => toast({ title: 'Failed', description: getApiErrorMessage(err), tone: 'error' }),
  });

  const resolveReportMutation = useMutation({
    mutationFn: async ({ reportId, status, deletePost }: { reportId: string; status: string; deletePost?: boolean }) =>
      (await api.patch(`/admin/reports/${reportId}`, { status, deletePost })).data,
    onSuccess: () => {
      toast({ title: 'Report processed', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
  });

  const deleteContestMutation = useMutation({
    mutationFn: async (contestId: string) => (await api.delete(`/admin/contests/${contestId}`)).data,
    onSuccess: () => {
      toast({ title: 'Contest removed', tone: 'info' });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
  });

  if (isLoading || !data) {
    return (
      <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 text-sm font-mono text-cosmic-muted">
        Loading admin control center...
      </div>
    );
  }

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-cosmic-coral">
            Role-Based Access Control (ADMIN)
          </span>
          <h1 className="font-display text-3xl font-bold text-cosmic-text flex items-center gap-2">
            <ShieldCheck className="w-7 h-7 text-cosmic-coral" /> Admin Control Panel
          </h1>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-mono">
          <Badge>{data.users.length} Users</Badge>
          <Badge>{data.problems.length} Problems</Badge>
          <Badge>{data.topics.length} Topics</Badge>
          <Badge className="text-cosmic-coral">{data.reports.filter((r) => r.status === 'OPEN').length} Open Reports</Badge>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'users', label: 'Users', icon: Users },
          { key: 'problems', label: 'Problems & Test Cases', icon: Code2 },
          { key: 'topics', label: 'DSA Topics & Lessons', icon: Compass },
          { key: 'contests', label: 'Contests', icon: Trophy },
          { key: 'gamification', label: 'Quests & Badges', icon: Sparkles },
          { key: 'reports', label: 'Reported Posts', icon: Flag },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              onClick={() => setTab(item.key as typeof tab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors ${
                tab === item.key
                  ? 'border-cosmic-coral bg-cosmic-coral/15 text-cosmic-coral'
                  : 'border-cosmic-border bg-cosmic-surface text-cosmic-muted hover:text-cosmic-text'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {item.label}
            </button>
          );
        })}
      </div>

      {/* USERS TAB */}
      {tab === 'users' && (
        <Card className="p-5 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-cosmic-border text-left text-xs font-mono text-cosmic-muted">
                <th className="py-2 pr-4">Username</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">XP / Rank</th>
                <th className="py-2">Moderation</th>
              </tr>
            </thead>
            <tbody>
              {data.users.map((u) => (
                <tr key={u.id} className="border-b border-cosmic-border/60">
                  <td className="py-2.5 pr-4 font-mono text-cosmic-text">@{u.username}</td>
                  <td className="py-2.5 pr-4 text-xs text-cosmic-muted">{u.email}</td>
                  <td className="py-2.5 pr-4">
                    <select
                      value={u.role}
                      onChange={(e) => userRoleMutation.mutate({ userId: u.id, role: e.target.value })}
                      className="h-8 rounded-lg border border-cosmic-border bg-cosmic-surface-2 px-2 text-xs font-mono"
                    >
                      <option value="USER">USER</option>
                      <option value="MODERATOR">MODERATOR</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs text-cosmic-cyan">
                    {u.profile?.xp ?? 0} XP ({u.profile?.rank ?? 'BRONZE'})
                  </td>
                  <td className="py-2.5">
                    <Button
                      size="sm"
                      variant={u.isBanned ? 'cyan' : 'danger'}
                      onClick={() => userRoleMutation.mutate({ userId: u.id, isBanned: !u.isBanned })}
                    >
                      {u.isBanned ? 'Unban' : 'Ban'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* PROBLEMS & TEST CASES TAB */}
      {tab === 'problems' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-6 p-5 space-y-3">
            <h2 className="font-display font-bold text-lg text-cosmic-text">Create CPVERSE-Owned Problem</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <Input
                placeholder="Title"
                value={probForm.title}
                onChange={(e) => setProbForm({ ...probForm, title: e.target.value })}
              />
              <Input
                placeholder="slug-id"
                value={probForm.slug}
                onChange={(e) => setProbForm({ ...probForm, slug: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <select
                value={probForm.difficulty}
                onChange={(e) => setProbForm({ ...probForm, difficulty: e.target.value })}
                className="h-10 rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-2 text-xs"
              >
                <option value="BEGINNER">BEGINNER</option>
                <option value="EASY">EASY</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HARD">HARD</option>
              </select>
              <Input
                placeholder="Tags"
                value={probForm.tags}
                onChange={(e) => setProbForm({ ...probForm, tags: e.target.value })}
              />
              <Input
                type="number"
                placeholder="XP"
                value={probForm.xpReward}
                onChange={(e) => setProbForm({ ...probForm, xpReward: e.target.value })}
              />
            </div>
            <Textarea
              rows={3}
              placeholder="Problem statement..."
              value={probForm.statement}
              onChange={(e) => setProbForm({ ...probForm, statement: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-2.5">
              <Textarea
                rows={2}
                placeholder="Sample Input"
                value={probForm.sampleInput}
                onChange={(e) => setProbForm({ ...probForm, sampleInput: e.target.value })}
              />
              <Textarea
                rows={2}
                placeholder="Sample Expected Output"
                value={probForm.sampleOutput}
                onChange={(e) => setProbForm({ ...probForm, sampleOutput: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Textarea
                rows={2}
                placeholder="Hidden Input (private)"
                value={probForm.hiddenInput}
                onChange={(e) => setProbForm({ ...probForm, hiddenInput: e.target.value })}
              />
              <Textarea
                rows={2}
                placeholder="Hidden Expected Output"
                value={probForm.hiddenOutput}
                onChange={(e) => setProbForm({ ...probForm, hiddenOutput: e.target.value })}
              />
            </div>
            <Button onClick={() => createProblemMutation.mutate()} disabled={createProblemMutation.isPending}>
              <Plus className="w-4 h-4" /> Create Owned Problem
            </Button>
          </Card>

          <Card className="lg:col-span-6 p-5 space-y-4">
            <h2 className="font-display font-bold text-lg text-cosmic-text">Attach Test Case to Problem</h2>
            <select
              value={tcForm.problemId}
              onChange={(e) => setTcForm({ ...tcForm, problemId: e.target.value })}
              className="w-full h-10 rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-3 text-xs"
            >
              <option value="">Select CPVERSE-owned problem...</option>
              {data.problems
                .filter((p) => p.isOwned)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p._count.testCases} cases)
                  </option>
                ))}
            </select>
            <Textarea
              rows={2}
              placeholder="Test Case stdin"
              value={tcForm.input}
              onChange={(e) => setTcForm({ ...tcForm, input: e.target.value })}
            />
            <Textarea
              rows={2}
              placeholder="Expected stdout"
              value={tcForm.expectedOutput}
              onChange={(e) => setTcForm({ ...tcForm, expectedOutput: e.target.value })}
            />
            <label className="flex items-center gap-2 text-xs text-cosmic-muted">
              <input
                type="checkbox"
                checked={tcForm.isHidden}
                onChange={(e) => setTcForm({ ...tcForm, isHidden: e.target.checked })}
              />
              Keep test case hidden from users
            </label>
            <Button onClick={() => addTestCaseMutation.mutate()} disabled={!tcForm.problemId}>
              Add Test Case
            </Button>
          </Card>
        </div>
      )}

      {/* DSA TOPICS TAB */}
      {tab === 'topics' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5 p-5 space-y-3">
            <h2 className="font-display font-bold text-lg text-cosmic-text">Add DSA Topic & Lesson</h2>
            <Input placeholder="slug (e.g. segment-trees)" value={topicForm.slug} onChange={(e) => setTopicForm({ ...topicForm, slug: e.target.value })} />
            <Input placeholder="Title" value={topicForm.title} onChange={(e) => setTopicForm({ ...topicForm, title: e.target.value })} />
            <Input placeholder="Category" value={topicForm.category} onChange={(e) => setTopicForm({ ...topicForm, category: e.target.value })} />
            <Textarea rows={2} placeholder="Summary" value={topicForm.summary} onChange={(e) => setTopicForm({ ...topicForm, summary: e.target.value })} />
            <Textarea rows={2} placeholder="Easy Explanation" value={topicForm.easyExplanation} onChange={(e) => setTopicForm({ ...topicForm, easyExplanation: e.target.value })} />
            <Textarea rows={2} placeholder="Detailed Concept" value={topicForm.detailedConcept} onChange={(e) => setTopicForm({ ...topicForm, detailedConcept: e.target.value })} />
            <Button onClick={() => createTopicMutation.mutate()}>Create DSA Topic</Button>
          </Card>
          <Card className="lg:col-span-7 p-5 space-y-2 max-h-[500px] overflow-y-auto">
            <h2 className="font-display font-bold text-lg text-cosmic-text">Existing Topics ({data.topics.length})</h2>
            {data.topics.map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-xl bg-cosmic-surface-2 px-3 py-2 text-xs">
                <div>
                  <span className="font-semibold text-cosmic-text">{t.title}</span>
                  <span className="text-cosmic-muted ml-2 font-mono">({t.category})</span>
                </div>
                <Link to={`/dsa-universe/${t.slug}`} className="text-cosmic-cyan hover:underline">
                  Open
                </Link>
              </div>
            ))}
          </Card>
        </div>
      )}

      {/* CONTESTS TAB */}
      {tab === 'contests' && (
        <Card className="p-5 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="font-display font-bold text-lg text-cosmic-text">Manage Contests</h2>
            <Link to="/contests/create">
              <Button size="sm">Create New Contest</Button>
            </Link>
          </div>
          {data.contests.map((c) => (
            <div key={c.id} className="flex items-center justify-between rounded-xl bg-cosmic-surface-2 px-4 py-3 text-xs">
              <div>
                <div className="font-semibold text-sm text-cosmic-text">{c.title}</div>
                <div className="font-mono text-cosmic-muted">
                  {c.status} • {c.type} • {c._count.problems} problems • {c._count.participants} participants
                </div>
              </div>
              <Button size="sm" variant="danger" onClick={() => deleteContestMutation.mutate(c.id)}>
                Delete
              </Button>
            </div>
          ))}
        </Card>
      )}

      {/* GAMIFICATION TAB */}
      {tab === 'gamification' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-5 space-y-3">
            <h2 className="font-display font-bold text-lg text-cosmic-text">Create Quest</h2>
            <Input placeholder="code (e.g. daily_graph)" value={questForm.code} onChange={(e) => setQuestForm({ ...questForm, code: e.target.value })} />
            <Input placeholder="Title" value={questForm.title} onChange={(e) => setQuestForm({ ...questForm, title: e.target.value })} />
            <Textarea rows={2} placeholder="Description" value={questForm.description} onChange={(e) => setQuestForm({ ...questForm, description: e.target.value })} />
            <div className="grid grid-cols-2 gap-2">
              <select value={questForm.frequency} onChange={(e) => setQuestForm({ ...questForm, frequency: e.target.value })} className="h-10 rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-2 text-xs">
                <option value="DAILY">DAILY</option>
                <option value="WEEKLY">WEEKLY</option>
              </select>
              <Input type="number" placeholder="XP Reward" value={questForm.xpReward} onChange={(e) => setQuestForm({ ...questForm, xpReward: e.target.value })} />
            </div>
            <Button onClick={() => createQuestMutation.mutate()}>Create Quest</Button>
          </Card>
          <Card className="p-5 space-y-2">
            <h2 className="font-display font-bold text-lg text-cosmic-text">Active Quests & Badges</h2>
            {data.quests.map((q) => (
              <div key={q.id} className="rounded-lg bg-cosmic-surface-2 px-3 py-2 text-xs flex justify-between">
                <span>{q.title} ({q.frequency})</span>
                <span className="font-mono text-cosmic-gold">+{q.xpReward} XP</span>
              </div>
            ))}
          </Card>
        </div>
      )}

      {/* REPORTS TAB */}
      {tab === 'reports' && (
        <Card className="p-5 space-y-3">
          <h2 className="font-display font-bold text-lg text-cosmic-text">Reported Content Moderation</h2>
          {data.reports.length === 0 ? (
            <p className="text-xs text-cosmic-muted">No reported posts in the queue.</p>
          ) : (
            data.reports.map((r) => (
              <div key={r.id} className="rounded-xl border border-cosmic-border bg-cosmic-surface-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge className="font-mono text-[10px]">{r.status}</Badge>
                    <span className="text-xs font-semibold text-cosmic-text">
                      {r.solutionPost?.title || r.communityPost?.title || 'Deleted Post'}
                    </span>
                  </div>
                  <p className="text-xs text-cosmic-muted">
                    Reported by @{r.reporter.username}: “{r.reason}”
                  </p>
                </div>
                {r.status === 'OPEN' && (
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => resolveReportMutation.mutate({ reportId: r.id, status: 'DISMISSED' })}>
                      Dismiss
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => resolveReportMutation.mutate({ reportId: r.id, status: 'RESOLVED', deletePost: true })}>
                      Delete Post & Resolve
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </Card>
      )}
    </div>
  );
}
