import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  Bookmark,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Plus,
  Code2,
  X,
  ShieldCheck,
} from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Card, Badge, DifficultyBadge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';

interface ProblemRow {
  id: string;
  slug: string;
  title: string;
  platform: string;
  isOwned: boolean;
  externalId: string | null;
  externalUrl: string | null;
  sourceAttribution: string;
  difficulty: string;
  rating: number | null;
  tags: string[];
  xpReward: number;
  acceptedCount: number;
  submissionCount: number;
  isBookmarked: boolean;
  isSolved: boolean;
  isSelfReported: boolean;
}

const PLATFORMS = ['ALL', 'CPVERSE', 'CODEFORCES', 'CSES', 'ATCODER', 'LEETCODE', 'CODECHEF'];
const DIFFICULTIES = ['ALL', 'BEGINNER', 'EASY', 'MEDIUM', 'HARD', 'EXPERT'];

export function ProblemsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [platform, setPlatform] = useState('ALL');
  const [difficulty, setDifficulty] = useState('ALL');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [solvedOnly, setSolvedOnly] = useState(false);
  const [curateOpen, setCurateOpen] = useState(false);

  const [curateForm, setCurateForm] = useState({
    title: '',
    platform: 'CODEFORCES',
    externalUrl: '',
    difficulty: 'MEDIUM',
    rating: '1200',
    tags: 'greedy, math',
    notes: '',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['problems', platform, difficulty, search, sort, bookmarkedOnly, solvedOnly],
    queryFn: async () =>
      (
        await api.get<{ total: number; problems: ProblemRow[] }>('/problems', {
          params: {
            platform,
            difficulty,
            search: search || undefined,
            sort,
            bookmarkedOnly,
            solvedOnly,
          },
        })
      ).data,
  });

  const bookmarkMutation = useMutation({
    mutationFn: async (slug: string) => (await api.post<{ bookmarked: boolean }>(`/problems/${slug}/bookmark`)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['problems'] }),
    onError: (err) => toast({ title: 'Sign in required', description: getApiErrorMessage(err), tone: 'error' }),
  });

  const syncCfMutation = useMutation({
    mutationFn: async () => (await api.post<{ synced: number; message: string }>('/problems/sync/codeforces')).data,
    onSuccess: (res) => {
      toast({ title: 'Codeforces Sync', description: res.message, tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['problems'] });
    },
    onError: (err) => toast({ title: 'Sync failed', description: getApiErrorMessage(err), tone: 'error' }),
  });

  const curateMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post('/problems/curate', {
          title: curateForm.title,
          platform: curateForm.platform,
          externalUrl: curateForm.externalUrl,
          difficulty: curateForm.difficulty,
          rating: curateForm.rating ? Number(curateForm.rating) : undefined,
          tags: curateForm.tags.split(',').map((t) => t.trim()).filter(Boolean),
          notes: curateForm.notes || undefined,
        })
      ).data,
    onSuccess: () => {
      toast({ title: 'External problem reference added', tone: 'success' });
      setCurateOpen(false);
      setCurateForm({
        title: '',
        platform: 'CODEFORCES',
        externalUrl: '',
        difficulty: 'MEDIUM',
        rating: '1200',
        tags: 'greedy, math',
        notes: '',
      });
      queryClient.invalidateQueries({ queryKey: ['problems'] });
    },
    onError: (err) => toast({ title: 'Failed to add link', description: getApiErrorMessage(err), tone: 'error' }),
  });

  const problems = data?.problems ?? [];

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-cosmic-cyan">
            Multi-Platform Discovery
          </span>
          <h1 className="font-display text-3xl font-bold text-cosmic-text mt-1">Problem Explorer</h1>
          <p className="text-sm text-cosmic-muted mt-1">
            Solve CPVERSE-owned problems with Judge0 hidden test cases, or track curated challenges from Codeforces, CSES, AtCoder, LeetCode & CodeChef.
          </p>
        </div>
        {user && (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => syncCfMutation.mutate()}
              disabled={syncCfMutation.isPending}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncCfMutation.isPending ? 'animate-spin' : ''}`} />
              Sync Codeforces API
            </Button>
            <Button size="sm" variant="primary" onClick={() => setCurateOpen(true)}>
              <Plus className="w-4 h-4" /> Add External Link
            </Button>
          </div>
        )}
      </div>

      {/* Filters */}
      <Card className="p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-cosmic-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, tag, or problem ID..."
              className="pl-10"
            />
          </div>
          <div className="md:col-span-3">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full h-10 rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-3 text-sm text-cosmic-text"
            >
              <option value="newest">Sort: Newest</option>
              <option value="xp">Sort: Highest XP</option>
              <option value="rating">Sort: Rating (Low → High)</option>
              <option value="accepted">Sort: Most Accepted</option>
            </select>
          </div>
          {user && (
            <div className="md:col-span-4 flex items-center gap-2">
              <Button
                size="sm"
                variant={bookmarkedOnly ? 'cyan' : 'outline'}
                onClick={() => setBookmarkedOnly((v) => !v)}
                className="flex-1"
              >
                <Bookmark className="w-3.5 h-3.5" /> Bookmarked
              </Button>
              <Button
                size="sm"
                variant={solvedOnly ? 'cyan' : 'outline'}
                onClick={() => setSolvedOnly((v) => !v)}
                className="flex-1"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Solved
              </Button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5 items-center">
          <span className="text-xs font-mono text-cosmic-muted mr-1">Platform:</span>
          {PLATFORMS.map((pl) => (
            <button
              key={pl}
              onClick={() => setPlatform(pl)}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono border transition-colors ${
                platform === pl
                  ? 'border-cosmic-cyan bg-cosmic-cyan/15 text-cosmic-cyan'
                  : 'border-cosmic-border bg-cosmic-surface-2 text-cosmic-muted hover:text-cosmic-text'
              }`}
            >
              {pl}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5 items-center">
          <span className="text-xs font-mono text-cosmic-muted mr-1">Difficulty:</span>
          {DIFFICULTIES.map((d) => (
            <button
              key={d}
              onClick={() => setDifficulty(d)}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono border transition-colors ${
                difficulty === d
                  ? 'border-cosmic-purple bg-cosmic-purple/20 text-cosmic-purple'
                  : 'border-cosmic-border bg-cosmic-surface-2 text-cosmic-muted hover:text-cosmic-text'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </Card>

      {/* Problem List */}
      {isLoading ? (
        <Card className="p-8 text-center text-sm font-mono text-cosmic-muted">Loading problems...</Card>
      ) : problems.length === 0 ? (
        <Card className="p-10 text-center space-y-2">
          <p className="font-display font-semibold text-cosmic-text">No problems match your filters</p>
          <p className="text-xs text-cosmic-muted">Try clearing search or platform filters.</p>
        </Card>
      ) : (
        <div className="overflow-hidden border border-cosmic-border rounded-lg bg-cosmic-surface">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-cosmic-border text-left text-xs font-mono text-cosmic-muted">
                <th className="w-10 px-3 py-2.5"></th>
                <th className="px-2 py-2.5">Problem</th>
                <th className="px-2 py-2.5">Difficulty</th>
                <th className="hidden md:table-cell px-2 py-2.5">Acceptance</th>
                <th className="hidden lg:table-cell px-2 py-2.5">Tags</th>
                <th className="w-28 px-3 py-2.5 text-right"></th>
              </tr>
            </thead>
            <tbody>
              {problems.map((p) => {
                const acceptance = p.submissionCount ? Math.round((p.acceptedCount / p.submissionCount) * 100) : 0;
                return (
                  <tr key={p.id} className="border-b border-cosmic-border last:border-0 hover:bg-cosmic-surface-2">
                    <td className="px-3 py-2.5">
                      {p.isSolved ? <CheckCircle2 className="h-4 w-4 text-cosmic-emerald" /> : <span className="block h-4 w-4 rounded-full border border-cosmic-border" />}
                    </td>
                    <td className="px-2 py-2.5">
                      <Link to={`/problems/${p.slug}`} className="font-medium text-cosmic-text hover:text-cosmic-purple">
                        {p.title}
                      </Link>
                      <div className="mt-0.5 text-[11px] font-mono text-cosmic-muted">{p.platform} • {p.sourceAttribution}</div>
                    </td>
                    <td className="px-2 py-2.5"><DifficultyBadge difficulty={p.difficulty} /></td>
                    <td className="hidden md:table-cell px-2 py-2.5 font-mono text-xs text-cosmic-muted">{acceptance}%</td>
                    <td className="hidden lg:table-cell px-2 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {p.tags.slice(0, 3).map((t) => <span key={t} className="rounded border border-cosmic-border px-1.5 py-0.5 text-[10px] font-mono text-cosmic-muted">{t}</span>)}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="flex justify-end gap-1">
                        {user && (
                          <button onClick={() => bookmarkMutation.mutate(p.slug)} title="Bookmark" className="h-8 w-8 inline-flex items-center justify-center text-cosmic-muted hover:text-cosmic-text">
                            <Bookmark className={`h-4 w-4 ${p.isBookmarked ? 'fill-cosmic-gold text-cosmic-gold' : ''}`} />
                          </button>
                        )}
                        <Link to={`/problems/${p.slug}`} className="inline-flex h-8 items-center rounded-md border border-cosmic-border px-2.5 text-xs font-medium text-cosmic-text hover:bg-cosmic-surface-2">
                          Solve
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Curate External Problem Modal */}
      {curateOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-cosmic-text">
                Curate External Problem Link
              </h2>
              <button onClick={() => setCurateOpen(false)}>
                <X className="w-5 h-5 text-cosmic-muted" />
              </button>
            </div>
            <p className="text-xs text-cosmic-muted">
              Link an official problem URL with proper source attribution. Do not paste copyrighted problem statements.
            </p>
            <div className="space-y-3">
              <Input
                placeholder="Problem Title (e.g. Subarray Divisibility)"
                value={curateForm.title}
                onChange={(e) => setCurateForm({ ...curateForm, title: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={curateForm.platform}
                  onChange={(e) => setCurateForm({ ...curateForm, platform: e.target.value })}
                  className="h-10 rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-3 text-sm text-cosmic-text"
                >
                  <option value="CODEFORCES">Codeforces</option>
                  <option value="CSES">CSES</option>
                  <option value="ATCODER">AtCoder</option>
                  <option value="LEETCODE">LeetCode</option>
                  <option value="CODECHEF">CodeChef</option>
                </select>
                <select
                  value={curateForm.difficulty}
                  onChange={(e) => setCurateForm({ ...curateForm, difficulty: e.target.value })}
                  className="h-10 rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-3 text-sm text-cosmic-text"
                >
                  {DIFFICULTIES.filter((d) => d !== 'ALL').map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <Input
                placeholder="Official Problem URL (https://...)"
                value={curateForm.externalUrl}
                onChange={(e) => setCurateForm({ ...curateForm, externalUrl: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  placeholder="Rating (optional)"
                  value={curateForm.rating}
                  onChange={(e) => setCurateForm({ ...curateForm, rating: e.target.value })}
                />
                <Input
                  placeholder="Tags (comma-separated)"
                  value={curateForm.tags}
                  onChange={(e) => setCurateForm({ ...curateForm, tags: e.target.value })}
                />
              </div>
              <Textarea
                rows={2}
                placeholder="Short study note or hint (optional)"
                value={curateForm.notes}
                onChange={(e) => setCurateForm({ ...curateForm, notes: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setCurateOpen(false)}>Cancel</Button>
              <Button onClick={() => curateMutation.mutate()} disabled={curateMutation.isPending}>
                {curateMutation.isPending ? 'Submitting...' : 'Add Reference'}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
