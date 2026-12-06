import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { ArrowLeft, Plus, Trash2, Trophy } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { Card, Badge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';

interface ProblemOption {
  id: string;
  title: string;
  platform: string;
  difficulty: string;
  isOwned: boolean;
}

export function CreateContestPage() {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startTimeLocal, setStartTimeLocal] = useState(() => {
    const d = new Date(Date.now() + 5 * 60 * 1000);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  });
  const [durationMinutes, setDurationMinutes] = useState('90');
  const [scoringRule, setScoringRule] = useState<'ICPC_POINTS' | 'ATCODER_POINTS'>('ICPC_POINTS');
  const [selectedProblems, setSelectedProblems] = useState<
    Array<{ problemId: string; label: string; points: number }>
  >([]);

  const { data: problemsData } = useQuery({
    queryKey: ['problems-for-contest'],
    queryFn: async () => (await api.get<{ problems: ProblemOption[] }>('/problems?limit=50')).data,
  });

  const createMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post<{ contest: { id: string } }>('/contests', {
          title,
          description,
          startTime: new Date(startTimeLocal).toISOString(),
          durationMinutes: Number(durationMinutes),
          scoringRule,
          type: 'COMMUNITY',
          problems: selectedProblems,
        })
      ).data,
    onSuccess: (res) => {
      toast({ title: 'Community Contest Published!', tone: 'success' });
      navigate(`/contests/${res.contest.id}`);
    },
    onError: (err) => toast({ title: 'Failed to create contest', description: getApiErrorMessage(err), tone: 'error' }),
  });

  function addProblem(problemId: string) {
    if (!problemId || selectedProblems.some((p) => p.problemId === problemId)) return;
    const nextLabel = String.fromCharCode(65 + selectedProblems.length);
    setSelectedProblems([...selectedProblems, { problemId, label: nextLabel, points: (selectedProblems.length + 1) * 100 }]);
  }

  const allProblems = problemsData?.problems ?? [];

  return (
    <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-6">
      <Link to="/contests" className="inline-flex items-center gap-1.5 text-sm text-cosmic-cyan hover:underline">
        <ArrowLeft className="w-4 h-4" /> Back to Contests
      </Link>

      <Card className="p-6 space-y-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-cosmic-text flex items-center gap-2">
            <Trophy className="w-6 h-6 text-cosmic-gold" /> Create Community Contest
          </h1>
          <p className="text-xs text-cosmic-muted mt-1">
            Combine CPVERSE Judge0-verified tasks and external curated problem links into a timed round.
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs text-cosmic-muted">Contest Title</label>
            <Input
              placeholder="e.g. Weekend Nebula Sprint #4"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div>
            <label className="text-xs text-cosmic-muted">Description & Rules</label>
            <Textarea
              rows={3}
              placeholder="Describe topics covered, scoring, and target rating range..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-cosmic-muted">Start Time</label>
              <Input
                type="datetime-local"
                value={startTimeLocal}
                onChange={(e) => setStartTimeLocal(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs text-cosmic-muted">Duration (minutes)</label>
              <Input
                type="number"
                min={15}
                max={360}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs text-cosmic-muted">Scoring Rule</label>
              <select
                value={scoringRule}
                onChange={(e) => setScoringRule(e.target.value as 'ICPC_POINTS' | 'ATCODER_POINTS')}
                className="w-full h-10 rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-3 text-sm text-cosmic-text"
              >
                <option value="ICPC_POINTS">ICPC Points + Penalty</option>
                <option value="ATCODER_POINTS">AtCoder Points</option>
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-cosmic-border space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-cosmic-text">Select Problems</label>
              <select
                defaultValue=""
                onChange={(e) => {
                  addProblem(e.target.value);
                  e.target.value = '';
                }}
                className="h-9 rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-3 text-xs text-cosmic-text max-w-xs"
              >
                <option value="">+ Add problem to contest...</option>
                {allProblems.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.platform}] {p.title} ({p.difficulty})
                  </option>
                ))}
              </select>
            </div>

            {selectedProblems.length === 0 ? (
              <p className="text-xs text-cosmic-muted">No problems added yet.</p>
            ) : (
              <div className="space-y-2">
                {selectedProblems.map((sp, idx) => {
                  const meta = allProblems.find((a) => a.id === sp.problemId);
                  return (
                    <div
                      key={sp.problemId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-cosmic-border bg-cosmic-surface-2 p-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Badge className="font-mono text-cosmic-cyan">{sp.label}</Badge>
                        <span className="text-sm font-medium text-cosmic-text truncate">
                          {meta?.title || sp.problemId}
                        </span>
                        <Badge className="text-[10px] font-mono">
                          {meta?.isOwned ? 'Judge0' : 'External'}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          className="w-24 h-8 text-xs font-mono"
                          value={sp.points}
                          onChange={(e) => {
                            const next = [...selectedProblems];
                            next[idx].points = Number(e.target.value) || 100;
                            setSelectedProblems(next);
                          }}
                        />
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() =>
                            setSelectedProblems(selectedProblems.filter((x) => x.problemId !== sp.problemId))
                          }
                        >
                          <Trash2 className="w-4 h-4 text-cosmic-coral" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Link to="/contests">
            <Button variant="ghost">Cancel</Button>
          </Link>
          <Button
            onClick={() => createMutation.mutate()}
            disabled={createMutation.isPending || selectedProblems.length === 0 || title.length < 4}
          >
            <Plus className="w-4 h-4" />
            {createMutation.isPending ? 'Publishing...' : 'Publish Contest'}
          </Button>
        </div>
      </Card>
    </div>
  );
}
