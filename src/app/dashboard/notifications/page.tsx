'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck } from 'lucide-react';
import Shell, { adminLinks, sellerLinks, useMe, userLinks } from '@/components/DashboardShell';
import { apiFetch, fmtDate } from '@/lib/api';
import { Empty, ErrorBox } from '@/components/ui';
import { useToast } from '@/components/toast';
import { broadcastLocalSync, useRealtimeSync } from '@/lib/realtime';

type Notification = {
  _id: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  link?: string;
  createdAt: string;
};

export default function Notifications() {
  const { me } = useMe();
  const toast = useToast();
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const hasLoadedRef = useRef(false);
  const reqIdRef = useRef(0);

  const links =
    me?.role === 'admin'
      ? adminLinks
      : me?.role === 'seller' && me?.sellerStatus === 'approved'
        ? sellerLinks
        : userLinks;

  const load = useCallback(async (silent = false) => {
    const reqId = ++reqIdRef.current;
    if (!hasLoadedRef.current && !silent) setLoading(true);
    if (!silent) setErr('');
    try {
      const j = await apiFetch('/notifications');
      if (reqId !== reqIdRef.current) return;
      setItems(Array.isArray(j.data) ? j.data : []);
      hasLoadedRef.current = true;
      setErr('');
    } catch (e) {
      if (reqId !== reqIdRef.current) return;
      if (!silent || !hasLoadedRef.current) {
        setErr((e as Error).message || 'Could not load notifications.');
      }
    } finally {
      if (reqId === reqIdRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeSync(['notification:created', 'notification:updated'], () => {
    void load(true);
  });

  async function read(id: string) {
    try {
      await apiFetch(`/notifications/${id}/read`, { method: 'PATCH' });
      reqIdRef.current += 1;
      setItems((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
      broadcastLocalSync('notification:updated', { entityId: id, action: 'read' });
    } catch (e) {
      toast((e as Error).message, false);
    }
  }

  async function all() {
    try {
      await apiFetch('/notifications/read-all', { method: 'PATCH' });
      reqIdRef.current += 1;
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      broadcastLocalSync('notification:updated', { action: 'read-all' });
      toast('All marked read');
    } catch (e) {
      toast((e as Error).message, false);
    }
  }

  const unreadCount = items.filter((n) => !n.read).length;

  return (
    <Shell
      title="Notifications"
      description={
        unreadCount ? `${unreadCount} unread update${unreadCount === 1 ? '' : 's'}` : 'All caught up.'
      }
      actions={
        items.length > 0 && unreadCount > 0 ? (
          <button className="btn-outline btn-sm" onClick={() => void all()}>
            <CheckCheck size={14} /> Mark all read
          </button>
        ) : undefined
      }
      links={links}
      guard={() => true}
    >
      {err && (
        <div className="mb-4">
          <ErrorBox msg={err} />
        </div>
      )}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card h-20 animate-pulse bg-stone-100" />
          ))}
        </div>
      ) : items.length ? (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n._id}
              className={`card p-4 transition-colors ${
                !n.read ? 'border-brand-300 bg-brand-50/40' : 'hover:border-stone-300'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      !n.read ? 'bg-brand-100 text-brand-700' : 'bg-stone-100 text-stone-400'
                    }`}
                  >
                    <Bell size={16} />
                  </span>
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 font-semibold text-slate-900">
                      <span className="truncate">{n.title}</span>
                      {!n.read && (
                        <span
                          className="h-2 w-2 shrink-0 rounded-full bg-brand-600"
                          aria-label="Unread"
                        />
                      )}
                    </p>
                    <p className="mt-0.5 text-sm text-stone-600">{n.message}</p>
                    <p className="mt-1 text-xs text-stone-400">{fmtDate(n.createdAt)}</p>
                  </div>
                </div>
                {!n.read && (
                  <button
                    className="btn-primary btn-sm shrink-0"
                    onClick={() => void read(n._id)}
                  >
                    Mark read
                  </button>
                )}
              </div>
              {n.link && (
                <Link
                  href={n.link}
                  className="ml-12 mt-2 inline-block text-sm font-semibold text-brand-700 hover:underline"
                >
                  Open →
                </Link>
              )}
            </div>
          ))}
        </div>
      ) : (
        <Empty msg="No notifications yet." />
      )}
    </Shell>
  );
}
