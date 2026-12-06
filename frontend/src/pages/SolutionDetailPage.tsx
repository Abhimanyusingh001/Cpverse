import React, { useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ThumbsUp,
  Bookmark,
  Copy,
  Check,
  MessageSquare,
  Flag,
  ExternalLink,
  Reply,
} from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Card, Badge, DifficultyBadge, RankBadge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Input';

interface CommentItem {
  id: string;
  parentId: string | null;
  content: string;
  createdAt: string;
  author: {
    username: string;
    profile: { displayName: string; rank: string } | null;
  };
}

interface SolutionDetail {
  solution: {
    id: string;
    title: string;
    problemTitle: string;
    problemUrl: string | null;
    platform: string;
    difficulty: string;
    tags: string[];
    language: string;
    approach: string;
    codeSnippet: string;
    timeComplexity: string;
    spaceComplexity: string;
    upvotesCount: number;
    commentsCount: number;
    viewsCount: number;
    isLiked: boolean;
    isBookmarked: boolean;
    createdAt: string;
    author: {
      username: string;
      profile: { displayName: string; rank: string; level: number } | null;
    };
    comments: CommentItem[];
  };
}

export function SolutionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [copied, setCopied] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['solution', id],
    queryFn: async () => (await api.get<SolutionDetail>(`/solutions/${id}`)).data,
    enabled: Boolean(id),
  });

  const likeMutation = useMutation({
    mutationFn: async () => (await api.post(`/solutions/${id}/like`)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['solution', id] }),
  });

  const bookmarkMutation = useMutation({
    mutationFn: async () => (await api.post(`/solutions/${id}/bookmark`)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['solution', id] }),
  });

  const commentMutation = useMutation({
    mutationFn: async (payload: { content: string; parentId?: string | null }) =>
      (await api.post(`/solutions/${id}/comments`, payload)).data,
    onSuccess: () => {
      setCommentText('');
      setReplyText('');
      setReplyTo(null);
      queryClient.invalidateQueries({ queryKey: ['solution', id] });
      toast({ title: 'Comment posted', tone: 'success' });
    },
    onError: (err) => toast({ title: 'Could not post comment', description: getApiErrorMessage(err), tone: 'error' }),
  });

  const reportMutation = useMutation({
    mutationFn: async (reason: string) =>
      (await api.post('/community/report', { solutionPostId: id, reason })).data,
    onSuccess: () => toast({ title: 'Reported for admin review', tone: 'info' }),
  });

  const commentsByParent = useMemo(() => {
    const map = new Map<string, CommentItem[]>();
    for (const c of data?.solution.comments ?? []) {
      const key = c.parentId || 'ROOT';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(c);
    }
    return map;
  }, [data?.solution.comments]);

  if (isLoading) {
    return (
      <div className="relative z-10 mx-auto max-w-4xl px-4 py-12 text-sm font-mono text-cosmic-muted">
        Loading editorial...
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="relative z-10 mx-auto max-w-3xl px-4 py-16">
        <Card className="p-8 text-center space-y-3">
          <h1 className="font-display text-2xl font-bold text-cosmic-text">Editorial Not Found</h1>
          <Link to="/solutions">
            <Button variant="outline">Back to Solution Hub</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const s = data.solution;

  function copyCode() {
    navigator.clipboard.writeText(s.codeSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-6">
      <Link to="/solutions" className="inline-flex items-center gap-1.5 text-sm text-cosmic-cyan hover:underline">
        <ArrowLeft className="w-4 h-4" /> Back to Solution Hub
      </Link>

      <Card className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="font-mono text-xs">{s.platform}</Badge>
            <Badge className="font-mono text-xs text-cosmic-cyan">{s.language}</Badge>
            <DifficultyBadge difficulty={s.difficulty} />
          </div>
          {s.problemUrl && (
            <Link
              to={s.problemUrl.startsWith('/') ? s.problemUrl : '#'}
              onClick={(e) => {
                if (!s.problemUrl!.startsWith('/')) {
                  e.preventDefault();
                  window.open(s.problemUrl!, '_blank', 'noreferrer');
                }
              }}
              className="text-xs text-cosmic-cyan hover:underline inline-flex items-center gap-1"
            >
              View Problem <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-bold text-cosmic-text">{s.title}</h1>

        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-cosmic-border">
          <Link to={`/u/${s.author.username}`} className="flex items-center gap-2.5 text-sm">
            <span className="font-semibold text-cosmic-text">@{s.author.username}</span>
            {s.author.profile?.rank && <RankBadge rank={s.author.profile.rank} />}
          </Link>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={s.isLiked ? 'cyan' : 'outline'}
              onClick={() => likeMutation.mutate()}
              disabled={!user}
            >
              <ThumbsUp className="w-3.5 h-3.5" /> Upvote ({s.upvotesCount})
            </Button>
            {user && (
              <>
                <Button size="sm" variant="outline" onClick={() => bookmarkMutation.mutate()}>
                  <Bookmark className={`w-3.5 h-3.5 ${s.isBookmarked ? 'fill-cosmic-gold text-cosmic-gold' : ''}`} />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    const reason = window.prompt('Reason for reporting this editorial:');
                    if (reason && reason.trim().length >= 5) reportMutation.mutate(reason.trim());
                  }}
                  title="Report post"
                >
                  <Flag className="w-3.5 h-3.5 text-cosmic-coral" />
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-cosmic-border bg-cosmic-surface-2 p-3">
            <div className="text-[11px] font-mono text-cosmic-muted">TIME COMPLEXITY</div>
            <div className="font-mono text-sm font-semibold text-cosmic-emerald mt-0.5">{s.timeComplexity}</div>
          </div>
          <div className="rounded-xl border border-cosmic-border bg-cosmic-surface-2 p-3">
            <div className="text-[11px] font-mono text-cosmic-muted">SPACE COMPLEXITY</div>
            <div className="font-mono text-sm font-semibold text-cosmic-cyan mt-0.5">{s.spaceComplexity}</div>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="font-display font-semibold text-lg text-cosmic-text">Approach & Proof</h2>
          <p className="text-sm text-cosmic-muted whitespace-pre-line leading-relaxed">{s.approach}</p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg text-cosmic-text">Implementation</h2>
            <Button size="sm" variant="ghost" onClick={copyCode}>
              {copied ? <Check className="w-4 h-4 text-cosmic-emerald" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied' : 'Copy Code'}
            </Button>
          </div>
          <pre className="rounded-xl border border-cosmic-border bg-[#070914] p-4 text-xs font-mono text-[#F4F5FF] overflow-x-auto leading-relaxed">
            <code>{s.codeSnippet}</code>
          </pre>
        </div>
      </Card>

      {/* Discussion / Comments */}
      <Card className="p-6 space-y-5">
        <h2 className="font-display text-lg font-bold text-cosmic-text flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-cosmic-cyan" />
          Discussion ({s.commentsCount})
        </h2>

        {user ? (
          <div className="space-y-2">
            <Textarea
              rows={3}
              placeholder="Ask a question, suggest an optimization, or discuss edge cases..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
            />
            <div className="flex justify-end">
              <Button
                size="sm"
                onClick={() => commentMutation.mutate({ content: commentText })}
                disabled={commentMutation.isPending || commentText.trim().length < 2}
              >
                Post Comment
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-cosmic-muted">
            <Link to="/login" className="text-cosmic-cyan hover:underline">Sign in</Link> to join the discussion.
          </p>
        )}

        <div className="space-y-3">
          {(commentsByParent.get('ROOT') ?? []).map((c) => (
            <div key={c.id} className="rounded-xl border border-cosmic-border bg-cosmic-surface-2 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <Link to={`/u/${c.author.username}`} className="text-xs font-semibold text-cosmic-cyan">
                  @{c.author.username}
                </Link>
                {user && (
                  <button
                    onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}
                    className="text-xs text-cosmic-muted hover:text-cosmic-text inline-flex items-center gap-1"
                  >
                    <Reply className="w-3 h-3" /> Reply
                  </button>
                )}
              </div>
              <p className="text-sm text-cosmic-text">{c.content}</p>

              {replyTo === c.id && (
                <div className="pt-2 space-y-2">
                  <Textarea
                    rows={2}
                    placeholder={`Reply to @${c.author.username}...`}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                  />
                  <div className="flex gap-2 justify-end">
                    <Button size="sm" variant="ghost" onClick={() => setReplyTo(null)}>Cancel</Button>
                    <Button
                      size="sm"
                      onClick={() => commentMutation.mutate({ content: replyText, parentId: c.id })}
                      disabled={replyText.trim().length < 2}
                    >
                      Send Reply
                    </Button>
                  </div>
                </div>
              )}

              {/* Nested replies */}
              {(commentsByParent.get(c.id) ?? []).map((rep) => (
                <div key={rep.id} className="ml-4 mt-2 pl-3 border-l-2 border-cosmic-purple/40 space-y-1">
                  <Link to={`/u/${rep.author.username}`} className="text-xs font-semibold text-cosmic-purple">
                    @{rep.author.username}
                  </Link>
                  <p className="text-xs text-cosmic-text">{rep.content}</p>
                </div>
              ))}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
