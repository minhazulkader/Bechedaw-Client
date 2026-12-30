'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import Shell, { adminLinks } from '@/components/DashboardShell';
import ConfirmDialog from '@/components/ConfirmDialog';
import { apiFetch, fmtDate } from '@/lib/api';
import { Badge, Empty, ErrorBox } from '@/components/ui';
import { useToast } from '@/components/toast';
import { useRealtimeSync } from '@/lib/realtime';

type AdminUser = {
  _id: string;
  name: string;
  email: string;
  role: string;
  sellerStatus?: string;
  banned?: boolean;
  createdAt: string;
};

export default function AdminUsers() {
  const toast = useToast();
  const [items, setItems] = useState<AdminUser[]>([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [banTarget, setBanTarget] = useState<AdminUser | null>(null);
  const [busy, setBusy] = useState(false);

  const hasLoadedRef = useRef(false);
  const reqIdRef = useRef(0);
  const qRef = useRef(q);
  qRef.current = q;

  const load = useCallback(async (s = qRef.current, silent = false) => {
    const reqId = ++reqIdRef.current;
    if (!hasLoadedRef.current && !silent) setLoading(true);
    if (!silent) setErr('');
    try {
      const j = await apiFetch(`/users?search=${encodeURIComponent(s)}`);
      if (reqId !== reqIdRef.current) return;
      setItems(Array.isArray(j.data) ? j.data : []);
      hasLoadedRef.current = true;
      setErr('');
    } catch (e) {
      if (reqId !== reqIdRef.current) return;
      if (!silent || !hasLoadedRef.current) {
        setErr((e as Error).message || 'Could not load users.');
      }
    } finally {
      if (reqId === reqIdRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load('');
  }, [load]);

  useRealtimeSync(['user:updated', 'sellerApplication:updated'], () => {
    void load(qRef.current, true);
  });

  async function act(id: string, path: string, body: object) {
    try {
      const res = await apiFetch(`/users/${id}/${path}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
      reqIdRef.current += 1;
      if (res?.data) {
        setItems((prev) => prev.map((u) => (u._id === id ? { ...u, ...res.data } : u)));
      }
      toast('Updated');
    } catch (e) {
      toast((e as Error).message, false);
    }
  }

  async function confirmBanToggle() {
    if (!banTarget || busy) return;
    setBusy(true);
    try {
      const res = await apiFetch(`/users/${banTarget._id}/ban`, {
        method: 'PATCH',
        body: JSON.stringify({ banned: !banTarget.banned }),
      });
      reqIdRef.current += 1;
      if (res?.data) {
        setItems((prev) => prev.map((u) => (u._id === banTarget._id ? { ...u, ...res.data } : u)));
      }
      toast(banTarget.banned ? 'User unbanned' : 'User banned');
      setBanTarget(null);
    } catch (e) {
      toast((e as Error).message, false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Shell
      title="Manage Users"
      description="Search accounts, review roles, inspect orders, and manage suspensions."
      links={adminLinks}
      guard={(m) => m.role === 'admin'}
    >
      <div className="relative mb-5 max-w-sm">
        <Search
          size={16}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
        />
        <input
          className="input !pl-10"
          placeholder="Search name or email…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            void load(e.target.value);
          }}
        />
      </div>

      {err && (
        <div className="mb-4">
          <ErrorBox msg={err} />
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card h-20 animate-pulse bg-stone-100" />
          ))}
        </div>
      ) : items.length ? (
        <div className="space-y-3">
          {items.map((u) => (
            <div key={u._id} className="card flex flex-col gap-3 p-4 transition-colors hover:border-brand-200 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">{u.name}</p>
                  <p className="truncate text-xs text-stone-500">{u.email}</p>
                  <p className="mt-0.5 text-xs text-stone-400">Joined {fmtDate(u.createdAt)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge>{u.role}</Badge>
                  {u.sellerStatus && u.sellerStatus !== 'none' && <Badge>{u.sellerStatus}</Badge>}
                  {u.banned && <span className="badge bg-red-600 text-white">banned</span>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    className="btn-ghost btn-sm"
                    href={`/dashboard/admin/orders?search=${encodeURIComponent(u.email)}`}
                  >
                    View Orders
                  </a>
                  <button
                    className={`btn-sm ${
                      u.banned ? 'btn-outline' : 'btn-ghost !text-red-600 hover:!bg-red-50'
                    }`}
                    onClick={() => setBanTarget(u)}
                  >
                    {u.banned ? 'Unban' : 'Ban'}
                  </button>
                  <select
                    aria-label={`Change role for ${u.name}`}
                    className="input !w-auto min-h-[36px] !py-1.5 text-xs sm:text-sm"
                    value={u.role}
                    onChange={(e) => void act(u._id, 'promote', { role: e.target.value })}
                  >
                    <option value="user">user</option>
                    <option value="seller">seller</option>
                    <option value="admin">admin</option>
                  </select>
                </div>
              </div>
          ))}
        </div>
      ) : (
        <Empty msg="No matching users found." />
      )}

      <ConfirmDialog
        open={Boolean(banTarget)}
        title={banTarget?.banned ? 'Unban user account?' : 'Ban user account?'}
        description={
          banTarget?.banned
            ? `Restore marketplace access for ${banTarget.name} (${banTarget.email})?`
            : `Suspend ${banTarget?.name || 'this user'} (${banTarget?.email || ''}) from accessing protected marketplace actions?`
        }
        confirmLabel={banTarget?.banned ? 'Unban user' : 'Ban user'}
        tone={banTarget?.banned ? 'primary' : 'danger'}
        busy={busy}
        onConfirm={() => void confirmBanToggle()}
        onCancel={() => !busy && setBanTarget(null)}
      />
    </Shell>
  );
}
