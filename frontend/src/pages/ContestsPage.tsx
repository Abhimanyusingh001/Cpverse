import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Trophy, Clock, Users, Plus, Play, Calendar, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { Card, Badge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface ContestSummary {
  id: string;
  slug: string;
  title: string;
  description: string;
  type: string;
  effectiveStatus: 'UPCOMING' | 'LIVE' | 'ENDED';
  startTime: string;
  durationMinutes: number;
  xpRewardPool: number;
  isDemo: boolean;
  joined: boolean;
  creator: { username: string };
  _count: { problems: number; participants: number };
}

export function ContestsPage() {
  const { user } = useAuth();
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'LIVE' | 'UPCOMING' | 'ENDED'>('ALL');

  const { data, isLoading } = useQuery({
    queryKey: ['contests', statusFilter],
    queryFn: async () =>
      (
        await api.get<{ contests: ContestSummary[] }>('/contests', {
          params: { status: statusFilter },
        })
      ).data,
  });

  const contests = data?.contests ?? [];

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-cosmic-gold">
            Timed Competitive Rounds
          </span>
          <h1 className="font-display text-3xl font-bold text-cosmic-text mt-1 flex items-center gap-2">
            <Trophy className="w-7 h-7 text-cosmic-gold" /> Virtual Contest Arena
          </h1>
          <p className="text-sm text-cosmic-muted mt-1">
            Compete in live rounds or launch any past contest in personal Virtual Replay mode with real-time Socket.io standings.
          </p>
        </div>

        {user && (
          <Link to="/contests/create">
            <Button>
              <Plus className="w-4 h-4" /> Create Community Contest
            </Button>
          </Link>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'ALL', label: 'All Contests' },
          { key: 'LIVE', label: 'Live Now' },
          { key: 'UPCOMING', label: 'Upcoming' },
          { key: 'ENDED', label: 'Past (Virtual Replay)' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setStatusFilter(tab.key as typeof statusFilter)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              statusFilter === tab.key
                ? 'border-cosmic-gold bg-cosmic-gold/15 text-cosmic-gold'
                : 'border-cosmic-border bg-cosmic-surface text-cosmic-muted hover:text-cosmic-text'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <Card className="p-8 text-center text-sm font-mono text-cosmic-muted">Loading contests...</Card>
      ) : contests.length === 0 ? (
        <Card className="p-10 text-center text-sm text-cosmic-muted">No contests match this filter.</Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {contests.map((c) => {
            const statusColor =
              c.effectiveStatus === 'LIVE'
                ? 'border-cosmic-emerald/40 bg-cosmic-emerald/15 text-cosmic-emerald'
                : c.effectiveStatus === 'UPCOMING'
                ? 'border-cosmic-cyan/40 bg-cosmic-cyan/15 text-cosmic-cyan'
                : 'border-cosmic-border bg-cosmic-surface-2 text-cosmic-muted';

            return (
              <Card key={c.id} className="p-5 flex flex-col justify-between hover:border-cosmic-gold/40">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge className={`font-mono text-[10px] ${statusColor}`}>
                      {c.effectiveStatus === 'LIVE' ? '● LIVE' : c.effectiveStatus}
                    </Badge>
                    <div className="flex items-center gap-1.5">
                      <Badge className="font-mono text-[10px]">{c.type}</Badge>
                      {c.isDemo && (
                        <Badge className="font-mono text-[10px] text-cosmic-purple">DEMO</Badge>
                      )}
                    </div>
                  </div>

                  <h2 className="font-display font-semibold text-lg text-cosmic-text">{c.title}</h2>
                  <p className="text-xs text-cosmic-muted line-clamp-2">{c.description}</p>

                  <div className="grid grid-cols-2 gap-2 text-xs font-mono text-cosmic-muted pt-1">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-cosmic-cyan" /> {c.durationMinutes} min
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-cosmic-purple" /> {c._count.participants} joined
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-cosmic-gold" /> +{c.xpRewardPool} XP pool
                    </span>
                    <span>{c._count.problems} problems</span>
                  </div>

                  <div className="text-[11px] font-mono text-cosmic-muted flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(c.startTime).toLocaleString()}
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-cosmic-border flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-cosmic-muted">by @{c.creator.username}</span>
                  <Link to={`/contests/${c.id}`}>
                    <Button size="sm" variant={c.effectiveStatus === 'LIVE' ? 'gold' : 'primary'}>
                      <Play className="w-3.5 h-3.5" />
                      {c.effectiveStatus === 'ENDED'
                        ? 'Virtual Replay'
                        : c.joined
                        ? 'Open Arena'
                        : 'Enter Contest'}
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
