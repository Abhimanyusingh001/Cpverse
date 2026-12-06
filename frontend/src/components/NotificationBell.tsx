import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export function NotificationBell() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () =>
      (
        await api.get<{ notifications: NotificationItem[]; unreadCount: number }>('/notifications')
      ).data,
    enabled: Boolean(user),
    refetchInterval: 30000,
  });

  const markAllMutation = useMutation({
    mutationFn: async () => (await api.post('/notifications/read-all')).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markOneMutation = useMutation({
    mutationFn: async (id: string) => (await api.patch(`/notifications/${id}/read`)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  if (!user) return null;

  const unread = data?.unreadCount ?? 0;
  const items = data?.notifications ?? [];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative h-9 w-9 rounded-xl border border-cosmic-border bg-cosmic-surface flex items-center justify-center text-cosmic-muted hover:text-cosmic-text hover:border-cosmic-cyan/40 transition-colors"
        aria-label="Notifications"
      >
        <Bell className="w-4 h-4" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-cosmic-coral text-[10px] font-mono font-bold text-white flex items-center justify-center">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-cosmic-border bg-cosmic-surface shadow-2xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-cosmic-border flex items-center justify-between bg-cosmic-surface-2">
            <span className="font-display font-semibold text-xs text-cosmic-text">
              Notifications ({unread} unread)
            </span>
            <button
              onClick={() => markAllMutation.mutate()}
              className="text-[11px] font-mono text-cosmic-cyan hover:underline inline-flex items-center gap-1"
            >
              <CheckCheck className="w-3.5 h-3.5" /> Read all
            </button>
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-cosmic-border/60">
            {items.length === 0 ? (
              <div className="p-4 text-xs text-cosmic-muted text-center">No notifications yet.</div>
            ) : (
              items.slice(0, 6).map((n) => (
                <Link
                  key={n.id}
                  to={n.link || '/notifications'}
                  onClick={() => {
                    if (!n.isRead) markOneMutation.mutate(n.id);
                    setOpen(false);
                  }}
                  className={`block px-4 py-3 hover:bg-cosmic-surface-2 transition-colors ${
                    !n.isRead ? 'bg-cosmic-purple/5' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-cosmic-text">{n.title}</span>
                    {!n.isRead && <span className="h-2 w-2 rounded-full bg-cosmic-cyan shrink-0" />}
                  </div>
                  <p className="text-[11px] text-cosmic-muted mt-0.5 line-clamp-2">{n.message}</p>
                </Link>
              ))
            )}
          </div>

          <Link
            to="/notifications"
            onClick={() => setOpen(false)}
            className="block py-2.5 text-center text-xs font-medium text-cosmic-cyan border-t border-cosmic-border hover:bg-cosmic-surface-2"
          >
            View Notification History
          </Link>
        </div>
      )}
    </div>
  );
}
