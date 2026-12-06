import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  ThumbsUp,
  MessageSquare,
  Bookmark,
  Plus,
  Search,
  X,
  Eye,
} from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Card, Badge, DifficultyBadge, RankBadge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';

interface SolutionRow {
  id: string;
  title: string;
  problemTitle: string;
  problemUrl: string | null;
  platform: string;
  difficulty: string;
  tags: string[];
  language: string;
  timeComplexity: string;
  spaceComplexity: string;
  upvotesCount: number;
  commentsCount: number;
  viewsCount: number;
  isDemo: boolean;
  isLiked: boolean;
  isBookmarked: boolean;
  createdAt: string;
  author: {
    username: string;
    profile: { displayName: string; rank: string } | null;
  };
}

export function SolutionsPage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [sort, setSort] = useState<'trending' | 'latest' | 'helpful'>('trending');
  const [search, setSearch] = useState('');
  const [platform, setPlatform] = useState('ALL');
  const [createOpen, setCreateOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    problemTitle: '',
    problemUrl: '',
    platform: 'CPVERSE',
    difficulty: 'MEDIUM',
    tags: 'arrays, binary-search',
    language: 'CPP',
    approach: '',
    codeSnippet: '',
    timeComplexity: 'O(N log N)',
    spaceComplexity: 'O(1)',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['solutions', sort, search, platform],
    queryFn: async () =>
      (
        await api.get<{ solutions: SolutionRow[] }>('/solutions', {
          params: { sort, search: search || undefined, platform },
        })
      ).data,
  });

  const likeMutation = useMutation({
    mutationFn: async (id: string) => (await api.post(`/solutions/${id}/like`)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['solutions'] }),
    onError: (err) => toast({ title: 'Sign in to upvote', description: getApiErrorMessage(err), tone: 'error' }),
  });

  const bookmarkMutation = useMutation({
    mutationFn: async (id: string) => (await api.post(`/solutions/${id}/bookmark`)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['solutions'] }),
  });

  const createMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post<{ xpAwarded: number }>('/solutions', {
          ...form,
          problemUrl: form.problemUrl || undefined,
          tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
        })
      ).data,
    onSuccess: async (res) => {
      toast({ title: `Editorial Published! (+${res.xpAwarded} XP)`, tone: 'success' });
      setCreateOpen(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['solutions'] }),
        refreshUser(),
      ]);
    },
    onError: (err) => toast({ title: 'Publish failed', description: getApiErrorMessage(err), tone: 'error' }),
  });

  const solutions = data?.solutions ?? [];

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-cosmic-emerald">
            Community Knowledge Base
          </span>
          <h1 className="font-display text-3xl font-bold text-cosmic-text mt-1 flex items-center gap-2">
            <BookOpen className="w-7 h-7 text-cosmic-emerald" /> Solution Hub
          </h1>
          <p className="text-sm text-cosmic-muted mt-1">
            Share clean approaches, time/space breakdowns, and syntax-highlighted code snippets (+60 XP per editorial).
          </p>
        </div>

        {user ? (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4" /> Publish Editorial
          </Button>
        ) : (
          <Link to="/login">
            <Button variant="outline">Sign In to Publish</Button>
          </Link>
        )}
      </div>

      {/* Filters & Tabs */}
      <Card className="p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex gap-1.5">
          {(['trending', 'latest', 'helpful'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setSort(tab)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize border transition-colors ${
                sort === tab
                  ? 'border-cosmic-cyan bg-cosmic-cyan/15 text-cosmic-cyan'
                  : 'border-cosmic-border bg-cosmic-surface-2 text-cosmic-muted hover:text-cosmic-text'
              }`}
            >
              {tab === 'helpful' ? 'Most Helpful' : tab}
            </button>
          ))}
        </div>

        <div className="flex flex-1 md:max-w-md gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-cosmic-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search editorials..."
              className="pl-9"
            />
          </div>
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="h-10 rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-3 text-xs text-cosmic-text"
          >
            <option value="ALL">All Platforms</option>
            <option value="CPVERSE">CPVERSE</option>
            <option value="CODEFORCES">Codeforces</option>
            <option value="CSES">CSES</option>
            <option value="ATCODER">AtCoder</option>
            <option value="LEETCODE">LeetCode</option>
          </select>
        </div>
      </Card>

      {isLoading ? (
        <Card className="p-8 text-center text-sm font-mono text-cosmic-muted">Loading editorials...</Card>
      ) : solutions.length === 0 ? (
        <Card className="p-10 text-center text-sm text-cosmic-muted">No editorials found.</Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {solutions.map((s) => (
            <Card key={s.id} className="p-5 flex flex-col justify-between hover:border-cosmic-cyan/40">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge className="font-mono text-[10px]">{s.platform}</Badge>
                    <Badge className="font-mono text-[10px] text-cosmic-cyan">{s.language}</Badge>
                    {s.isDemo && (
                      <Badge className="font-mono text-[10px] text-cosmic-purple border-cosmic-purple/30 bg-cosmic-purple/10">
                        DEMO
                      </Badge>
                    )}
                  </div>
                  <DifficultyBadge difficulty={s.difficulty} />
                </div>

                <Link
                  to={`/solutions/${s.id}`}
                  className="block font-display font-semibold text-lg text-cosmic-text hover:text-cosmic-cyan transition-colors"
                >
                  {s.title}
                </Link>

                <div className="text-xs text-cosmic-muted font-mono">
                  Problem: {s.problemTitle} • Time: {s.timeComplexity} • Space: {s.spaceComplexity}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {s.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded px-2 py-0.5 text-[10px] font-mono bg-cosmic-surface-2 text-cosmic-muted"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-cosmic-border flex items-center justify-between gap-3">
                <Link to={`/u/${s.author.username}`} className="flex items-center gap-2 text-xs">
                  <span className="font-medium text-cosmic-text">@{s.author.username}</span>
                  {s.author.profile?.rank && <RankBadge rank={s.author.profile.rank} />}
                </Link>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => likeMutation.mutate(s.id)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-mono border transition-colors ${
                      s.isLiked
                        ? 'border-cosmic-emerald bg-cosmic-emerald/15 text-cosmic-emerald'
                        : 'border-cosmic-border bg-cosmic-surface-2 text-cosmic-muted hover:text-cosmic-text'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" /> {s.upvotesCount}
                  </button>
                  <Link
                    to={`/solutions/${s.id}`}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-mono border border-cosmic-border bg-cosmic-surface-2 text-cosmic-muted"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> {s.commentsCount}
                  </Link>
                  <span className="inline-flex items-center gap-1 text-xs font-mono text-cosmic-muted">
                    <Eye className="w-3.5 h-3.5" /> {s.viewsCount}
                  </span>
                  {user && (
                    <button
                      onClick={() => bookmarkMutation.mutate(s.id)}
                      className="text-cosmic-muted hover:text-cosmic-gold"
                    >
                      <Bookmark className={`w-4 h-4 ${s.isBookmarked ? 'fill-cosmic-gold text-cosmic-gold' : ''}`} />
                    </button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Publish Editorial Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-2xl p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-cosmic-text">Publish New Editorial</h2>
              <button onClick={() => setCreateOpen(false)}>
                <X className="w-5 h-5 text-cosmic-muted" />
              </button>
            </div>
            <div className="space-y-3">
              <Input
                placeholder="Editorial Title (e.g. Two-Pointer Proof for Container Problem)"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  placeholder="Problem Name"
                  value={form.problemTitle}
                  onChange={(e) => setForm({ ...form, problemTitle: e.target.value })}
                />
                <Input
                  placeholder="Problem URL (optional)"
                  value={form.problemUrl}
                  onChange={(e) => setForm({ ...form, problemUrl: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <select
                  value={form.platform}
                  onChange={(e) => setForm({ ...form, platform: e.target.value })}
                  className="h-10 rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-3 text-xs text-cosmic-text"
                >
                  <option value="CPVERSE">CPVERSE</option>
                  <option value="CODEFORCES">Codeforces</option>
                  <option value="CSES">CSES</option>
                  <option value="ATCODER">AtCoder</option>
                  <option value="LEETCODE">LeetCode</option>
                  <option value="CODECHEF">CodeChef</option>
                </select>
                <select
                  value={form.difficulty}
                  onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                  className="h-10 rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-3 text-xs text-cosmic-text"
                >
                  <option value="BEGINNER">BEGINNER</option>
                  <option value="EASY">EASY</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HARD">HARD</option>
                  <option value="EXPERT">EXPERT</option>
                </select>
                <select
                  value={form.language}
                  onChange={(e) => setForm({ ...form, language: e.target.value })}
                  className="h-10 rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-3 text-xs text-cosmic-text"
                >
                  <option value="CPP">C++</option>
                  <option value="JAVA">Java</option>
                  <option value="PYTHON">Python</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Input
                  placeholder="Tags (comma-separated)"
                  value={form.tags}
                  onChange={(e) => setForm({ ...form, tags: e.target.value })}
                />
                <Input
                  placeholder="Time Complexity"
                  value={form.timeComplexity}
                  onChange={(e) => setForm({ ...form, timeComplexity: e.target.value })}
                />
                <Input
                  placeholder="Space Complexity"
                  value={form.spaceComplexity}
                  onChange={(e) => setForm({ ...form, spaceComplexity: e.target.value })}
                />
              </div>
              <Textarea
                rows={4}
                placeholder="Explain your intuition, edge cases, and proof (min 20 chars)..."
                value={form.approach}
                onChange={(e) => setForm({ ...form, approach: e.target.value })}
              />
              <Textarea
                rows={5}
                className="font-mono text-xs"
                placeholder="Paste clean code snippet..."
                value={form.codeSnippet}
                onChange={(e) => setForm({ ...form, codeSnippet: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button onClick={() => createMutation.mutate()} disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Publishing...' : 'Publish (+60 XP)'}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
