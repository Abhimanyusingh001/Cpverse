import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { io } from 'socket.io-client';
import {
  ArrowLeft,
  Clock,
  Trophy,
  CheckCircle2,
  ExternalLink,
  Flag,
  Play,
  ShieldCheck,
  Radio,
} from 'lucide-react';
import { api, getApiErrorMessage, SOCKET_BASE_URL } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Card, Badge, DifficultyBadge, RankBadge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { CodeWorkspace, LanguageCode, SampleCase } from '@/components/CodeWorkspace';

interface ContestProblemEntry {
  id: string;
  label: string;
  points: number;
  problemId: string;
  problem: {
    id: string;
    slug: string;
    title: string;
    platform: string;
    isOwned: boolean;
    externalUrl: string | null;
    sourceAttribution: string;
    difficulty: string;
    statement: string;
    inputFormat: string;
    outputFormat: string;
    constraints: string;
    timeLimitMs: number;
    memoryLimitMb: number;
    starterCpp: string;
    starterJava: string;
    starterPython: string;
    testCases: SampleCase[];
  };
}

interface StandingRow {
  position: number;
  userId: string;
  username: string;
  displayName: string;
  rank: string;
  verifiedScore: number;
  penaltyMinutes: number;
  selfReportedCount: number;
  solvedCount: number;
}

interface ContestPayload {
  contest: {
    id: string;
    title: string;
    description: string;
    effectiveStatus: 'UPCOMING' | 'LIVE' | 'ENDED';
    startTime: string;
    durationMinutes: number;
    xpRewardPool: number;
    problems: ContestProblemEntry[];
  };
  participant: {
    id: string;
    virtualStartedAt: string | null;
    finishedAt: string | null;
    verifiedScore: number;
    selfReportedCount: number;
    penaltyMinutes: number;
    solvedProblemIds: string[];
    xpRewardClaimed: boolean;
  } | null;
  submissions: Array<{
    id: string;
    contestProblemId: string;
    language: LanguageCode;
    verdict: string;
    isVerified: boolean;
    pointsAwarded: number;
    elapsedMinutes: number;
    createdAt: string;
    sourceCode: string;
    contestProblem: { label: string };
  }>;
  standings: StandingRow[];
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return '00:00:00';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

export function ContestArenaPage() {
  const { id } = useParams<{ id: string }>();
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [activeProblemIdx, setActiveProblemIdx] = useState(0);
  const [rightTab, setRightTab] = useState<'workspace' | 'standings' | 'submissions'>('workspace');
  const [liveStandings, setLiveStandings] = useState<StandingRow[] | null>(null);
  const [nowMs, setNowMs] = useState(Date.now());

  const { data, isLoading, isError } = useQuery({
    queryKey: ['contest', id],
    queryFn: async () => (await api.get<ContestPayload>(`/contests/${id}`)).data,
    enabled: Boolean(id),
  });

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!id) return;
    const socket = io(SOCKET_BASE_URL, { transports: ['websocket', 'polling'] });
    socket.emit('contest:join', id);
    socket.on('contest:standings', (payload: { contestId: string; standings: StandingRow[] }) => {
      if (payload.contestId === id) {
        setLiveStandings(payload.standings);
      }
    });
    return () => {
      socket.emit('contest:leave', id);
      socket.disconnect();
    };
  }, [id]);

  const joinMutation = useMutation({
    mutationFn: async () => (await api.post(`/contests/${id}/join`)).data,
    onSuccess: () => {
      toast({ title: 'Joined Contest!', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['contest', id] });
    },
    onError: (err) => toast({ title: 'Could not join', description: getApiErrorMessage(err), tone: 'error' }),
  });

  const startVirtualMutation = useMutation({
    mutationFn: async () => (await api.post(`/contests/${id}/start-virtual`)).data,
    onSuccess: () => {
      toast({ title: 'Virtual Contest Timer Started!', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['contest', id] });
    },
    onError: (err) => toast({ title: 'Could not start virtual timer', description: getApiErrorMessage(err), tone: 'error' }),
  });

  const finishMutation = useMutation({
    mutationFn: async () => (await api.post<{ xpAwarded: number }>(`/contests/${id}/finish`)).data,
    onSuccess: async (res) => {
      toast({ title: `Contest Finished! (+${res.xpAwarded} XP)`, tone: 'success' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['contest', id] }),
        refreshUser(),
      ]);
    },
  });

  const selfReportMutation = useMutation({
    mutationFn: async (contestProblemId: string) =>
      (
        await api.post(`/contests/${id}/submit`, {
          contestProblemId,
          mode: 'SELF_REPORT',
          language: 'CPP',
        })
      ).data,
    onSuccess: () => {
      toast({ title: 'External solve tracked (Self-Reported)', tone: 'info' });
      queryClient.invalidateQueries({ queryKey: ['contest', id] });
    },
    onError: (err) => toast({ title: 'Failed', description: getApiErrorMessage(err), tone: 'error' }),
  });

  if (isLoading) {
    return (
      <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 text-sm font-mono text-cosmic-muted">
        Initializing contest arena...
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="relative z-10 mx-auto max-w-3xl px-4 py-16">
        <Card className="p-8 text-center space-y-3">
          <h1 className="font-display text-2xl font-bold text-cosmic-text">Contest Not Found</h1>
          <Link to="/contests">
            <Button variant="outline">Back to Contests</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const { contest, participant, submissions } = data;
  const standings = liveStandings ?? data.standings;
  const currentEntry = contest.problems[activeProblemIdx];

  const anchorMs = participant?.virtualStartedAt
    ? new Date(participant.virtualStartedAt).getTime()
    : new Date(contest.startTime).getTime();
  const endMs = anchorMs + contest.durationMinutes * 60 * 1000;
  const remainingMs = endMs - nowMs;

  return (
    <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 py-6 space-y-4">
      {/* Header Bar */}
      <Card className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/contests" className="text-xs text-cosmic-cyan hover:underline inline-flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" /> Contests
            </Link>
            <Badge className="font-mono text-[10px] text-cosmic-gold">{contest.effectiveStatus}</Badge>
            <Badge className="font-mono text-[10px] text-cosmic-emerald inline-flex items-center gap-1">
              <Radio className="w-3 h-3" /> Live Socket.io Standings
            </Badge>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-cosmic-text">{contest.title}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-4 py-2 text-center">
            <div className="text-[10px] font-mono text-cosmic-muted uppercase">
              {participant?.virtualStartedAt ? 'Virtual Remaining' : 'Contest Timer'}
            </div>
            <div className="font-mono text-lg font-bold text-cosmic-cyan flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              {formatCountdown(remainingMs)}
            </div>
          </div>

          {participant && (
            <div className="rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-4 py-2 text-center">
              <div className="text-[10px] font-mono text-cosmic-muted uppercase">Verified Score</div>
              <div className="font-mono text-lg font-bold text-cosmic-gold">
                {participant.verifiedScore} pts
              </div>
            </div>
          )}

          {!user ? (
            <Link to="/login">
              <Button size="sm">Sign In to Compete</Button>
            </Link>
          ) : !participant ? (
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => joinMutation.mutate()}>
                Join
              </Button>
              <Button size="sm" variant="gold" onClick={() => startVirtualMutation.mutate()}>
                <Play className="w-3.5 h-3.5" /> Start Virtual Timer
              </Button>
            </div>
          ) : !participant.virtualStartedAt && !participant.finishedAt ? (
            <Button size="sm" variant="gold" onClick={() => startVirtualMutation.mutate()}>
              <Play className="w-3.5 h-3.5" /> Start Personal Timer
            </Button>
          ) : !participant.finishedAt ? (
            <Button size="sm" variant="primary" onClick={() => finishMutation.mutate()}>
              Finish & Claim XP
            </Button>
          ) : (
            <Badge className="text-cosmic-emerald border-cosmic-emerald/40 bg-cosmic-emerald/15 py-1.5 px-3">
              Completed (+XP Claimed)
            </Badge>
          )}
        </div>
      </Card>

      {/* Problem Switcher + Mode Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {contest.problems.map((cp, idx) => {
            const isVerifiedSolved = participant?.solvedProblemIds.includes(cp.problemId);
            return (
              <button
                key={cp.id}
                onClick={() => {
                  setActiveProblemIdx(idx);
                  setRightTab('workspace');
                }}
                className={`px-3.5 py-2 rounded-xl border text-xs font-mono font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  activeProblemIdx === idx && rightTab === 'workspace'
                    ? 'border-cosmic-cyan bg-cosmic-cyan/15 text-cosmic-cyan'
                    : 'border-cosmic-border bg-cosmic-surface text-cosmic-text hover:border-cosmic-cyan/40'
                }`}
              >
                {isVerifiedSolved && <CheckCircle2 className="w-3.5 h-3.5 text-cosmic-emerald" />}
                {cp.label}. {cp.problem.title} ({cp.points}p)
              </button>
            );
          })}
        </div>

        <div className="flex gap-1.5">
          {(['workspace', 'standings', 'submissions'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setRightTab(tab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize border transition-colors ${
                rightTab === tab
                  ? 'border-cosmic-purple bg-cosmic-purple/20 text-cosmic-purple'
                  : 'border-cosmic-border bg-cosmic-surface text-cosmic-muted hover:text-cosmic-text'
              }`}
            >
              {tab === 'standings' ? `Standings (${standings.length})` : tab}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      {rightTab === 'workspace' && currentEntry && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <Card className="lg:col-span-5 p-5 space-y-4 lg:max-h-[700px] lg:overflow-y-auto">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="font-mono text-cosmic-cyan">Problem {currentEntry.label}</Badge>
              <Badge className="font-mono text-cosmic-gold">{currentEntry.points} pts</Badge>
              <DifficultyBadge difficulty={currentEntry.problem.difficulty} />
              {currentEntry.problem.isOwned ? (
                <Badge className="font-mono text-[10px] text-cosmic-emerald border-cosmic-emerald/35 bg-cosmic-emerald/10">
                  <ShieldCheck className="w-3 h-3" /> Judge0 Verified
                </Badge>
              ) : (
                <Badge className="font-mono text-[10px] text-cosmic-gold border-cosmic-gold/35 bg-cosmic-gold/10">
                  External Link
                </Badge>
              )}
            </div>

            <h2 className="font-display text-xl font-bold text-cosmic-text">
              {currentEntry.problem.title}
            </h2>

            <p className="text-sm text-cosmic-text whitespace-pre-line leading-relaxed">
              {currentEntry.problem.statement}
            </p>

            {currentEntry.problem.inputFormat && (
              <div>
                <h3 className="text-xs font-mono uppercase text-cosmic-muted">Input Format</h3>
                <p className="text-xs text-cosmic-muted whitespace-pre-line mt-1">
                  {currentEntry.problem.inputFormat}
                </p>
              </div>
            )}

            {currentEntry.problem.constraints && (
              <pre className="rounded-xl bg-cosmic-surface-2 p-2.5 font-mono text-xs text-cosmic-gold whitespace-pre-wrap">
                {currentEntry.problem.constraints}
              </pre>
            )}

            {!currentEntry.problem.isOwned && (
              <div className="rounded-xl border border-cosmic-gold/35 bg-cosmic-gold/10 p-4 space-y-3">
                <p className="text-xs text-cosmic-text">
                  <strong>External Problem:</strong> Solve on {currentEntry.problem.platform}, then record your self-reported solve below. Self-reported solves are tracked separately from Judge0-verified scores.
                </p>
                <div className="flex flex-wrap gap-2">
                  {currentEntry.problem.externalUrl && (
                    <a href={currentEntry.problem.externalUrl} target="_blank" rel="noreferrer">
                      <Button size="sm" variant="cyan">
                        Open Problem <ExternalLink className="w-3.5 h-3.5" />
                      </Button>
                    </a>
                  )}
                  {participant && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => selfReportMutation.mutate(currentEntry.id)}
                      disabled={selfReportMutation.isPending}
                    >
                      <Flag className="w-3.5 h-3.5 text-cosmic-gold" /> Record Self-Reported Solve
                    </Button>
                  )}
                </div>
              </div>
            )}
          </Card>

          <div className="lg:col-span-7">
            <CodeWorkspace
              storageKey={`contest_${contest.id}_${currentEntry.id}`}
              isOwnedProblem={currentEntry.problem.isOwned}
              starterCodes={{
                CPP: currentEntry.problem.starterCpp,
                JAVA: currentEntry.problem.starterJava,
                PYTHON: currentEntry.problem.starterPython,
              }}
              sampleCases={currentEntry.problem.testCases}
              onSubmitCustom={
                currentEntry.problem.isOwned
                  ? async ({ language, sourceCode }) => {
                      const res = await api.post<{
                        submission: {
                          verdict: string;
                          passedCases?: number;
                          totalCases?: number;
                          pointsAwarded?: number;
                        };
                        standings: StandingRow[];
                      }>(`/contests/${contest.id}/submit`, {
                        contestProblemId: currentEntry.id,
                        mode: 'JUDGE0',
                        language,
                        sourceCode,
                      });
                      setLiveStandings(res.data.standings);
                      toast({
                        title: `Contest Verdict: ${res.data.submission.verdict}`,
                        description:
                          res.data.submission.verdict === 'ACCEPTED'
                            ? `+${res.data.submission.pointsAwarded ?? 0} verified contest pts`
                            : undefined,
                        tone: res.data.submission.verdict === 'ACCEPTED' ? 'success' : 'error',
                      });
                      queryClient.invalidateQueries({ queryKey: ['contest', id] });
                      return { submission: res.data.submission };
                    }
                  : undefined
              }
            />
          </div>
        </div>
      )}

      {rightTab === 'standings' && (
        <Card className="p-5 space-y-4 overflow-x-auto">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-cosmic-text flex items-center gap-2">
              <Trophy className="w-5 h-5 text-cosmic-gold" /> Live Contest Standings
            </h2>
            <span className="text-xs font-mono text-cosmic-muted">
              Verified Judge0 Points ranked above Self-Reported external solves
            </span>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-cosmic-border text-left text-xs font-mono text-cosmic-muted">
                <th className="py-2 pr-4">#</th>
                <th className="py-2 pr-4">Competitor</th>
                <th className="py-2 pr-4">Verified Score</th>
                <th className="py-2 pr-4">Penalty</th>
                <th className="py-2 pr-4">Verified Solved</th>
                <th className="py-2">Self-Reported (External)</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((row) => (
                <tr key={row.userId} className="border-b border-cosmic-border/60">
                  <td className="py-2.5 pr-4 font-mono font-bold text-cosmic-gold">#{row.position}</td>
                  <td className="py-2.5 pr-4">
                    <Link to={`/u/${row.username}`} className="inline-flex items-center gap-2 hover:text-cosmic-cyan">
                      <span className="font-medium text-cosmic-text">@{row.username}</span>
                      <RankBadge rank={row.rank} />
                    </Link>
                  </td>
                  <td className="py-2.5 pr-4 font-mono font-bold text-cosmic-emerald">{row.verifiedScore}</td>
                  <td className="py-2.5 pr-4 font-mono text-cosmic-muted">{row.penaltyMinutes}m</td>
                  <td className="py-2.5 pr-4 font-mono text-cosmic-cyan">{row.solvedCount}</td>
                  <td className="py-2.5 font-mono text-cosmic-gold">{row.selfReportedCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {rightTab === 'submissions' && (
        <Card className="p-5 space-y-3">
          <h2 className="font-display text-lg font-bold text-cosmic-text">Your Contest Submissions</h2>
          {submissions.length === 0 ? (
            <p className="text-xs text-cosmic-muted">No submissions yet in this contest.</p>
          ) : (
            <div className="space-y-2">
              {submissions.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-4 py-2.5 text-xs font-mono"
                >
                  <div className="flex items-center gap-3">
                    <Badge>{s.contestProblem.label}</Badge>
                    <span
                      className={
                        s.verdict === 'ACCEPTED'
                          ? 'text-cosmic-emerald font-bold'
                          : s.verdict === 'SELF_REPORTED'
                          ? 'text-cosmic-gold font-bold'
                          : 'text-cosmic-coral font-bold'
                      }
                    >
                      {s.verdict}
                    </span>
                    <span className="text-cosmic-muted">{s.language}</span>
                  </div>
                  <div className="text-cosmic-muted">
                    {s.isVerified ? 'Judge0 Verified' : 'Self-Reported'} • +{s.pointsAwarded} pts • {s.elapsedMinutes}m
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
