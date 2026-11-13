'use client';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { useEffect, useState } from 'react';

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

export default function NotificationsPage() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    loadNotifications();
  }, [user]);

  const loadNotifications = async () => {
    try {
      const res = await apiClient.get(
        `/notifications?page=${page}&limit=${pageSize}`,
      );
      if (page === 1) {
        setNotifications(res?.notifications ?? []);
      } else {
        setNotifications((prev) => [...prev, ...(res?.notifications ?? [])]);
      }
      setError(null);
    } catch (e: any) {
      setError(e.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  const markRead = async (id: string) => {
    try {
      await apiClient.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n)),
      );
    } catch {
      /* ignore */
    }
  };

  const markAllRead = async () => {
    try {
      await apiClient.patch('/notifications/read-all');
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, readAt: new Date().toISOString() })),
      );
    } catch {
      /* ignore */
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8 lg:py-24">
        <h1 className="text-text text-3xl font-bold mb-8">Notifications</h1>
        <div className="grid gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="rounded-card h-20 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 sm:px-6 lg:px-8 lg:py-24 text-center">
        <h2 className="text-text text-xl font-bold mb-2">Unable to load notifications</h2>
        <p className="text-muted">{error}</p>
        <Button onClick={loadNotifications} className="bg-accent hover:bg-accent-hover">
          Retry
        </Button>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8 lg:py-24">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-text text-3xl font-bold">Notifications</h1>
        <Button onClick={markAllRead} variant="outline" size="sm">
          Mark all as read
        </Button>
      </div>

      {notifications.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-muted">No notifications yet.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`rounded-card border p-4 transition-colors hover:bg-white/5 ${!n.readAt ? 'bg-white/5' : ''}`}
              onClick={() => {
                markRead(n.id);
                if (n.link) window.location.href = n.link;
              }}
            >
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 shrink-0 mt-0.5">
                  <span className="text-[10px] text-muted">{n.type.charAt(0).toUpperCase()}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-text text-sm font-medium">{n.title}</p>
                  {n.body && <p className="text-muted text-sm mt-1">{n.body}</p>}
                  <div className="mt-2 flex items-center gap-2">
                    <span
                      className={`text-[10px] font-medium ${
                        n.readAt ? 'text-emerald-400' : 'text-muted'
                      }`}
                    >
                      {n.readAt ? 'Read' : 'Unread'}
                    </span>
                    <span className="text-[10px] text-muted">
                      {new Date(n.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
