import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Cpu,
  Bookmark,
  Flag,
} from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Card, Badge, DifficultyBadge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { CodeWorkspace, SampleCase, SubmissionRecord } from '@/components/CodeWorkspace';

interface ProblemDetailPayload {
  problem: {
    id: string;
    slug: string;
    title: string;
    platform: string;
    isOwned: boolean;
    externalUrl: string | null;
    sourceAttribution: string;
    difficulty: string;
    rating: number | null;
    tags: string[];
    statement: string;
    inputFormat: string;
    outputFormat: string;
    constraints: string;
    timeLimitMs: number;
    memoryLimitMb: number;
    xpReward: number;
    starterCpp: string;
    starterJava: string;
    starterPython: string;
    hiddenTestCasesCount: number;
    isBookmarked: boolean;
    isSolved: boolean;
    isSelfReported: boolean;
    testCases: SampleCase[];
  };
  submissions: SubmissionRecord[];
}

export function ProblemDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['problem', slug],
    queryFn: async () => (await api.get<ProblemDetailPayload>(`/problems/${slug}`)).data,
    enabled: Boolean(slug),
  });

  const bookmarkMutation = useMutation({
    mutationFn: async () => (await api.post(`/problems/${slug}/bookmark`)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['problem', slug] }),
  });

  const selfReportMutation = useMutation({
    mutationFn: async () => (await api.post<{ xpAwarded: number }>(`/problems/${slug}/self-report`)).data,
    onSuccess: async (res) => {
      toast({
        title: 'External Solve Recorded (Self-Reported)',
        description: res.xpAwarded ? `+${res.xpAwarded} tracking XP awarded` : 'Updated solve log',
        tone: 'success',
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['problem', slug] }),
        refreshUser(),
      ]);
    },
    onError: (err) => toast({ title: 'Could not record solve', description: getApiErrorMessage(err), tone: 'error' }),
  });

  if (isLoading) {
    return (
      <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 text-sm font-mono text-cosmic-muted">
        Loading problem workspace...
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="relative z-10 mx-auto max-w-3xl px-4 py-16">
        <Card className="p-8 text-center space-y-3">
          <h1 className="font-display text-2xl font-bold text-cosmic-text">Problem Not Found</h1>
          <Link to="/problems">
            <Button variant="outline">Back to Problem Explorer</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const { problem, submissions } = data;

  return (
    <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 py-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/problems" className="inline-flex items-center gap-1.5 text-sm text-cosmic-cyan hover:underline">
          <ArrowLeft className="w-4 h-4" /> Problem Explorer
        </Link>
        <div className="flex items-center gap-2">
          {user && (
            <Button size="sm" variant="outline" onClick={() => bookmarkMutation.mutate()}>
              <Bookmark className={`w-3.5 h-3.5 ${problem.isBookmarked ? 'fill-cosmic-gold text-cosmic-gold' : ''}`} />
              {problem.isBookmarked ? 'Bookmarked' : 'Bookmark'}
            </Button>
          )}
          <Link to="/solutions">
            <Button size="sm" variant="ghost">Community Editorials</Button>
          </Link>
        </div>
      </div>

      {/* Responsive Split-Pane Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Statement Panel */}
        <div className="lg:col-span-5 rounded-lg border border-cosmic-border bg-cosmic-surface p-5 space-y-4 lg:h-[650px] lg:overflow-y-auto">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="font-mono text-[11px]">{problem.platform}</Badge>
              <DifficultyBadge difficulty={problem.difficulty} />
              {problem.isOwned ? (
                <Badge className="font-mono text-[11px] text-cosmic-emerald border-cosmic-emerald/35 bg-cosmic-emerald/10">
                  <ShieldCheck className="w-3 h-3" /> Judge0 Verified
                </Badge>
              ) : (
                <Badge className="font-mono text-[11px] text-cosmic-gold border-cosmic-gold/35 bg-cosmic-gold/10">
                  External Reference
                </Badge>
              )}
              {problem.isSolved && (
                <Badge className="text-cosmic-emerald border-cosmic-emerald/40 bg-cosmic-emerald/15">
                  <CheckCircle2 className="w-3 h-3" /> Solved
                </Badge>
              )}
            </div>

            <h1 className="font-display text-2xl font-bold text-cosmic-text">{problem.title}</h1>

            <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-cosmic-muted">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> {problem.timeLimitMs} ms
              </span>
              <span className="inline-flex items-center gap-1">
                <Cpu className="w-3.5 h-3.5" /> {problem.memoryLimitMb} MB
              </span>
              <span className="text-cosmic-purple">+{problem.xpReward} XP</span>
              {problem.isOwned && (
                <span>{problem.hiddenTestCasesCount} hidden test cases</span>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-cosmic-border space-y-3 text-sm">
            <div>
              <h2 className="font-display font-semibold text-cosmic-cyan text-xs uppercase tracking-wider mb-1">
                Problem Statement
              </h2>
              <p className="text-cosmic-text whitespace-pre-line leading-relaxed">{problem.statement}</p>
            </div>

            {problem.inputFormat && (
              <div>
                <h3 className="font-display font-semibold text-cosmic-muted text-xs uppercase tracking-wider mb-1">
                  Input Format
                </h3>
                <p className="text-cosmic-muted whitespace-pre-line text-xs leading-relaxed">
                  {problem.inputFormat}
                </p>
              </div>
            )}

            {problem.outputFormat && (
              <div>
                <h3 className="font-display font-semibold text-cosmic-muted text-xs uppercase tracking-wider mb-1">
                  Output Format
                </h3>
                <p className="text-cosmic-muted whitespace-pre-line text-xs leading-relaxed">
                  {problem.outputFormat}
                </p>
              </div>
            )}

            {problem.constraints && (
              <div>
                <h3 className="font-display font-semibold text-cosmic-muted text-xs uppercase tracking-wider mb-1">
                  Constraints
                </h3>
                <pre className="rounded-xl bg-cosmic-surface-2 p-2.5 font-mono text-xs text-cosmic-gold whitespace-pre-wrap">
                  {problem.constraints}
                </pre>
              </div>
            )}

            {!problem.isOwned && (
              <div className="rounded-xl border border-cosmic-gold/35 bg-cosmic-gold/10 p-4 space-y-3">
                <p className="text-xs text-cosmic-text">
                  <strong>External Platform Problem:</strong> Attribution: {problem.sourceAttribution}. Open the original problem to submit on {problem.platform}, then optionally track your solve below.
                </p>
                <div className="flex flex-wrap gap-2">
                  {problem.externalUrl && (
                    <a href={problem.externalUrl} target="_blank" rel="noreferrer">
                      <Button size="sm" variant="cyan">
                        Open on {problem.platform} <ExternalLink className="w-3.5 h-3.5" />
                      </Button>
                    </a>
                  )}
                  {user && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => selfReportMutation.mutate()}
                      disabled={selfReportMutation.isPending}
                    >
                      <Flag className="w-3.5 h-3.5 text-cosmic-gold" />
                      {problem.isSelfReported ? 'Self-Reported (Tracked)' : 'Mark Self-Reported Solve'}
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Monaco IDE Panel */}
        <div className="lg:col-span-7">
          <CodeWorkspace
            storageKey={problem.slug}
            problemId={problem.id}
            isOwnedProblem={problem.isOwned}
            starterCodes={{
              CPP: problem.starterCpp,
              JAVA: problem.starterJava,
              PYTHON: problem.starterPython,
            }}
            sampleCases={problem.testCases}
            submissions={submissions}
            onSubmissionSuccess={() => queryClient.invalidateQueries({ queryKey: ['problem', slug] })}
          />
        </div>
      </div>
    </div>
  );
}
