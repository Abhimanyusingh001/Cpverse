import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Sparkles, Award, CheckCircle2, Lock, Flame } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Card, Badge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface QuestsPayload {
  quests: Array<{
    id: string;
    title: string;
    description: string;
    frequency: 'DAILY' | 'WEEKLY';
    targetCount: number;
    xpReward: number;
    progress: number;
    completed: boolean;
    claimed: boolean;
  }>;
  achievements: Array<{
    id: string;
    title: string;
    description: string;
    tier: string;
    xpBonus: number;
    unlocked: boolean;
    unlockedAt: string | null;
  }>;
}

export function QuestsPage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['quests-page'],
    queryFn: async () => (await api.get<QuestsPayload>('/quests')).data,
  });

  const claimMutation = useMutation({
    mutationFn: async (questId: string) => (await api.post<{ xpAwarded: number }>(`/quests/${questId}/claim`)).data,
    onSuccess: async (res) => {
      toast({ title: `Quest Reward Claimed! +${res.xpAwarded} XP`, tone: 'success' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['quests-page'] }),
        refreshUser(),
      ]);
    },
    onError: (err) => toast({ title: 'Cannot claim yet', description: getApiErrorMessage(err), tone: 'error' }),
  });

  const quests = data?.quests ?? [];
  const achievements = data?.achievements ?? [];

  return (
    <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-cosmic-gold">
            Missions & Trophies
          </span>
          <h1 className="font-display text-3xl font-bold text-cosmic-text mt-1 flex items-center gap-2">
            <Sparkles className="w-7 h-7 text-cosmic-gold" /> Quests & Achievements
          </h1>
          <p className="text-sm text-cosmic-muted mt-1">
            Complete daily and weekly quests to earn bonus XP and unlock permanent achievement badges.
          </p>
        </div>

        {user ? (
          <Badge className="font-mono text-cosmic-coral border-cosmic-coral/35 bg-cosmic-coral/10 px-3 py-1.5">
            <Flame className="w-4 h-4" /> Streak: {user.profile?.currentStreak ?? 0} days
          </Badge>
        ) : (
          <Link to="/login">
            <Button size="sm">Sign In to Track Progress</Button>
          </Link>
        )}
      </div>

      {isLoading ? (
        <Card className="p-8 text-center text-sm font-mono text-cosmic-muted">Loading quests...</Card>
      ) : (
        <>
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-cosmic-text">Active Quests</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {quests.map((q) => {
                const pct = Math.min(100, Math.round((q.progress / q.targetCount) * 100));
                return (
                  <Card key={q.id} className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge className="font-mono text-[10px] text-cosmic-purple">{q.frequency}</Badge>
                          <h3 className="font-display font-semibold text-base text-cosmic-text">{q.title}</h3>
                        </div>
                        <p className="text-xs text-cosmic-muted mt-1">{q.description}</p>
                      </div>
                      <span className="font-mono text-sm font-bold text-cosmic-gold shrink-0">
                        +{q.xpReward} XP
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-1">
                      <div className="flex-1 h-2 rounded-full bg-cosmic-surface-2 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-cosmic-purple to-cosmic-cyan"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs text-cosmic-muted">
                        {q.progress}/{q.targetCount}
                      </span>
                      {user && q.completed && !q.claimed && (
                        <Button
                          size="sm"
                          variant="gold"
                          onClick={() => claimMutation.mutate(q.id)}
                          disabled={claimMutation.isPending}
                        >
                          Claim XP
                        </Button>
                      )}
                      {q.claimed && (
                        <span className="text-xs font-mono text-cosmic-emerald inline-flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" /> Claimed
                        </span>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-cosmic-text flex items-center gap-2">
              <Award className="w-5 h-5 text-cosmic-gold" /> Achievement Badges
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {achievements.map((a) => (
                <Card
                  key={a.id}
                  className={`p-5 space-y-2 ${
                    a.unlocked
                      ? 'border-cosmic-gold/45 bg-cosmic-gold/5'
                      : 'opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Badge className="font-mono text-[10px]">{a.tier}</Badge>
                    {a.unlocked ? (
                      <CheckCircle2 className="w-4 h-4 text-cosmic-emerald" />
                    ) : (
                      <Lock className="w-4 h-4 text-cosmic-muted" />
                    )}
                  </div>
                  <h3 className="font-display font-semibold text-base text-cosmic-text">{a.title}</h3>
                  <p className="text-xs text-cosmic-muted">{a.description}</p>
                  <div className="text-xs font-mono text-cosmic-purple pt-1">+{a.xpBonus} XP Bonus</div>
                </Card>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
