import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { Card, Badge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export function NotificationsPage() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () =>
      (await api.get<{ notifications: NotificationItem[]; unreadCount: number }>('/notifications')).data,
  });

  const markAllMutation = useMutation({
    mutationFn: async () => (await api.post('/notifications/read-all')).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markOneMutation = useMutation({
    mutationFn: async (id: string) => (await api.patch(`/notifications/${id}/read`)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const items = data?.notifications ?? [];

  return (
    <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-cosmic-cyan">Activity Feed</span>
          <h1 className="font-display text-3xl font-bold text-cosmic-text flex items-center gap-2">
            <Bell className="w-7 h-7 text-cosmic-cyan" /> Notifications
          </h1>
        </div>
        <Button size="sm" variant="outline" onClick={() => markAllMutation.mutate()}>
          <CheckCheck className="w-4 h-4" /> Mark All Read
        </Button>
      </div>

      {isLoading ? (
        <Card className="p-8 text-center text-sm font-mono text-cosmic-muted">Loading...</Card>
      ) : items.length === 0 ? (
        <Card className="p-10 text-center text-sm text-cosmic-muted">You are all caught up.</Card>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <Card
              key={n.id}
              className={`p-4 flex items-start justify-between gap-4 ${
                !n.isRead ? 'border-cosmic-cyan/40 bg-cosmic-cyan/5' : ''
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge className="font-mono text-[10px]">{n.type}</Badge>
                  <span className="font-semibold text-sm text-cosmic-text">{n.title}</span>
                  {!n.isRead && <span className="h-2 w-2 rounded-full bg-cosmic-cyan" />}
                </div>
                <p className="text-xs text-cosmic-muted">{n.message}</p>
                <div className="text-[10px] font-mono text-cosmic-muted">
                  {new Date(n.createdAt).toLocaleString()}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {n.link && (
                  <Link to={n.link}>
                    <Button size="sm" variant="outline" onClick={() => !n.isRead && markOneMutation.mutate(n.id)}>
                      Open
                    </Button>
                  </Link>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
