import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  ExternalLink,
  BookOpen,
  Code2,
  Sparkles,
  Lock,
} from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Card, Badge, DifficultyBadge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface TopicDetailPayload {
  topic: {
    id: string;
    slug: string;
    title: string;
    category: string;
    summary: string;
    difficulty: string;
    xpReward: number;
    estimatedMinutes: number;
    completed: boolean;
    unlocked: boolean;
    prerequisites: Array<{ id: string; slug: string; title: string }>;
    lessons: Array<{
      id: string;
      title: string;
      easyExplanation: string;
      detailedConcept: string;
      patterns: Array<{ name: string; description: string; whenToUse: string }>;
      cppCode: string;
      javaCode: string;
      pythonCode: string;
      timeComplexity: string;
      spaceComplexity: string;
      sourceLinks: Array<{ label: string; url: string; source: string }>;
    }>;
  };
  practiceProblems: Array<{
    id: string;
    slug: string;
    title: string;
    platform: string;
    difficulty: string;
    xpReward: number;
    isOwned: boolean;
    externalUrl: string | null;
  }>;
  relatedSolutions: Array<{
    id: string;
    title: string;
    problemTitle: string;
    upvotesCount: number;
    timeComplexity: string;
    author: { username: string };
  }>;
}

export function TopicDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [lang, setLang] = useState<'cpp' | 'java' | 'python'>('cpp');
  const [copied, setCopied] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['topic', slug],
    queryFn: async () => (await api.get<TopicDetailPayload>(`/topics/${slug}`)).data,
    enabled: Boolean(slug),
  });

  const completeMutation = useMutation({
    mutationFn: async () => (await api.post(`/topics/${slug}/complete`)).data,
    onSuccess: async (res: { alreadyCompleted?: boolean; xpAwarded?: number; newlyUnlockedAchievements?: string[] }) => {
      if (res.alreadyCompleted) {
        toast({ title: 'Topic already mastered', tone: 'info' });
      } else {
        toast({
          title: `Topic Completed! +${res.xpAwarded ?? 0} XP`,
          description: res.newlyUnlockedAchievements?.length
            ? `Unlocked badge: ${res.newlyUnlockedAchievements.join(', ')}`
            : 'Next tier topics are now unlocked!',
          tone: 'success',
        });
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['topic', slug] }),
        queryClient.invalidateQueries({ queryKey: ['topics'] }),
        refreshUser(),
      ]);
    },
    onError: (err) => {
      toast({ title: 'Cannot complete topic yet', description: getApiErrorMessage(err), tone: 'error' });
    },
  });

  if (isLoading) {
    return (
      <div className="relative z-10 mx-auto max-w-5xl px-4 py-12 text-sm font-mono text-cosmic-muted">
        Loading DSA topic module...
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="relative z-10 mx-auto max-w-3xl px-4 py-16">
        <Card className="p-8 text-center space-y-3">
          <h1 className="font-display text-2xl font-bold text-cosmic-text">Topic Not Found</h1>
          <Link to="/dsa-universe">
            <Button variant="outline">Back to DSA Universe</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const { topic, practiceProblems, relatedSolutions } = data;
  const lesson = topic.lessons[0];
  const codeText = lesson
    ? lang === 'cpp'
      ? lesson.cppCode
      : lang === 'java'
      ? lesson.javaCode
      : lesson.pythonCode
    : '';

  function copyCode() {
    navigator.clipboard.writeText(codeText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link to="/dsa-universe" className="inline-flex items-center gap-1.5 text-sm text-cosmic-cyan hover:underline">
          <ArrowLeft className="w-4 h-4" /> Back to DSA Universe
        </Link>
        <Badge className="font-mono text-cosmic-purple border-cosmic-purple/30 bg-cosmic-purple/10">
          +{topic.xpReward} XP Reward
        </Badge>
      </div>

      {/* Topic Header */}
      <Card className="p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono uppercase tracking-wider text-cosmic-cyan">
                {topic.category}
              </span>
              <DifficultyBadge difficulty={topic.difficulty} />
              <span className="text-xs font-mono text-cosmic-muted inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> ~{topic.estimatedMinutes} min
              </span>
            </div>
            <h1 className="font-display text-3xl font-bold text-cosmic-text">{topic.title}</h1>
            <p className="text-sm text-cosmic-muted max-w-3xl">{topic.summary}</p>
            {topic.prerequisites.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-cosmic-muted">
                <span>Prerequisites:</span>
                {topic.prerequisites.map((pre) => (
                  <Link
                    key={pre.id}
                    to={`/dsa-universe/${pre.slug}`}
                    className="rounded-full border border-cosmic-border bg-cosmic-surface-2 px-2.5 py-0.5 text-cosmic-cyan hover:border-cosmic-cyan/50"
                  >
                    {pre.title}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="shrink-0">
            {!user ? (
              <Link to="/login">
                <Button variant="primary">Sign In to Track & Earn XP</Button>
              </Link>
            ) : topic.completed ? (
              <Button variant="secondary" disabled>
                <CheckCircle2 className="w-4 h-4 text-cosmic-emerald" /> Topic Mastered
              </Button>
            ) : !topic.unlocked ? (
              <Button variant="outline" disabled>
                <Lock className="w-4 h-4" /> Complete Prerequisites First
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() => completeMutation.mutate()}
                disabled={completeMutation.isPending}
              >
                <Sparkles className="w-4 h-4" />
                {completeMutation.isPending ? 'Recording Mastery...' : `Mark Complete (+${topic.xpReward} XP)`}
              </Button>
            )}
          </div>
        </div>
      </Card>

      {lesson && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Explanations & Patterns */}
          <div className="lg:col-span-7 space-y-6">
            <Card className="p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-cosmic-text">{lesson.title}</h2>
              <div className="rounded-xl border border-cosmic-cyan/30 bg-cosmic-cyan/5 p-4 space-y-1.5">
                <div className="text-xs font-mono uppercase tracking-wider text-cosmic-cyan">
                  Intuition (Easy Explanation)
                </div>
                <p className="text-sm text-cosmic-text leading-relaxed">{lesson.easyExplanation}</p>
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-mono uppercase tracking-wider text-cosmic-purple">
                  Deep-Dive Concepts
                </div>
                <p className="text-sm text-cosmic-muted leading-relaxed">{lesson.detailedConcept}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="rounded-xl border border-cosmic-border bg-cosmic-surface-2 p-3">
                  <div className="text-[11px] font-mono text-cosmic-muted">TIME COMPLEXITY</div>
                  <div className="font-mono text-sm font-semibold text-cosmic-emerald mt-1">
                    {lesson.timeComplexity}
                  </div>
                </div>
                <div className="rounded-xl border border-cosmic-border bg-cosmic-surface-2 p-3">
                  <div className="text-[11px] font-mono text-cosmic-muted">SPACE COMPLEXITY</div>
                  <div className="font-mono text-sm font-semibold text-cosmic-cyan mt-1">
                    {lesson.spaceComplexity}
                  </div>
                </div>
              </div>
            </Card>

            {/* Key Patterns */}
            <Card className="p-6 space-y-4">
              <h3 className="font-display text-lg font-bold text-cosmic-text">Important Patterns</h3>
              <div className="space-y-3">
                {lesson.patterns.map((pat) => (
                  <div
                    key={pat.name}
                    className="rounded-xl border border-cosmic-border bg-cosmic-surface-2 p-4 space-y-1"
                  >
                    <div className="font-semibold text-sm text-cosmic-gold">{pat.name}</div>
                    <p className="text-xs text-cosmic-text">{pat.description}</p>
                    <p className="text-xs text-cosmic-muted">
                      <span className="text-cosmic-cyan font-mono">When to use:</span> {pat.whenToUse}
                    </p>
                  </div>
                ))}
              </div>
            </Card>

            {/* Code Examples */}
            <Card className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display text-lg font-bold text-cosmic-text flex items-center gap-2">
                  <Code2 className="w-5 h-5 text-cosmic-cyan" /> Reference Implementation
                </h3>
                <div className="flex items-center gap-2">
                  {(['cpp', 'java', 'python'] as const).map((l) => (
                    <button
                      key={l}
                      onClick={() => setLang(l)}
                      className={`px-3 py-1 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                        lang === l
                          ? 'border-cosmic-cyan bg-cosmic-cyan/15 text-cosmic-cyan'
                          : 'border-cosmic-border bg-cosmic-surface-2 text-cosmic-muted hover:text-cosmic-text'
                      }`}
                    >
                      {l === 'cpp' ? 'C++17' : l === 'java' ? 'Java' : 'Python 3'}
                    </button>
                  ))}
                  <Button size="sm" variant="ghost" onClick={copyCode}>
                    {copied ? <Check className="w-3.5 h-3.5 text-cosmic-emerald" /> : <Copy className="w-3.5 h-3.5" />}
                  </Button>
                </div>
              </div>
              <pre className="rounded-xl border border-cosmic-border bg-[#070914] p-4 text-xs font-mono text-[#F4F5FF] overflow-x-auto leading-relaxed">
                <code>{codeText}</code>
              </pre>
            </Card>
          </div>

          {/* Practice Problems, Editorials, Sources */}
          <div className="lg:col-span-5 space-y-6">
            <Card className="p-5 space-y-4">
              <h3 className="font-display font-semibold text-base text-cosmic-text">
                Practice Problems
              </h3>
              {practiceProblems.length === 0 ? (
                <p className="text-xs text-cosmic-muted">Browse the Problem Explorer for additional drills.</p>
              ) : (
                <div className="space-y-2.5">
                  {practiceProblems.map((prob) => (
                    <div
                      key={prob.id}
                      className="rounded-xl border border-cosmic-border bg-cosmic-surface-2 p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <Link
                          to={`/problems/${prob.slug}`}
                          className="text-sm font-medium text-cosmic-text hover:text-cosmic-cyan truncate block"
                        >
                          {prob.title}
                        </Link>
                        <div className="text-[11px] font-mono text-cosmic-muted">
                          {prob.platform} • +{prob.xpReward} XP
                        </div>
                      </div>
                      <DifficultyBadge difficulty={prob.difficulty} />
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-5 space-y-4">
              <h3 className="font-display font-semibold text-base text-cosmic-text flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-cosmic-emerald" /> Related Editorials
              </h3>
              {relatedSolutions.length === 0 ? (
                <p className="text-xs text-cosmic-muted">Be the first to publish an editorial for this topic!</p>
              ) : (
                <div className="space-y-2.5">
                  {relatedSolutions.map((sol) => (
                    <Link
                      key={sol.id}
                      to={`/solutions/${sol.id}`}
                      className="block rounded-xl border border-cosmic-border bg-cosmic-surface-2 p-3 hover:border-cosmic-emerald/40"
                    >
                      <div className="text-xs font-semibold text-cosmic-text">{sol.title}</div>
                      <div className="text-[11px] font-mono text-cosmic-muted mt-1">
                        @{sol.author.username} • {sol.timeComplexity} • ▲ {sol.upvotesCount}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-5 space-y-3">
              <h3 className="font-display font-semibold text-base text-cosmic-text">
                External References & Attribution
              </h3>
              <div className="space-y-2">
                {lesson.sourceLinks.map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-3 py-2.5 text-xs hover:border-cosmic-cyan/50"
                  >
                    <div>
                      <div className="font-medium text-cosmic-text">{src.label}</div>
                      <div className="text-[10px] font-mono text-cosmic-muted">Source: {src.source}</div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-cosmic-cyan shrink-0" />
                  </a>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
