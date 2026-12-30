'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import Shell, { adminLinks } from '@/components/DashboardShell';
import ConfirmDialog from '@/components/ConfirmDialog';
import { apiFetch, fmtDate } from '@/lib/api';
import { Badge, Empty, ErrorBox } from '@/components/ui';
import { useToast } from '@/components/toast';
import { broadcastLocalSync, useRealtimeSync } from '@/lib/realtime';

type SellerApplication = {
  _id: string;
  businessName: string;
  businessDescription?: string;
  phone: string;
  address: string;
  status: string;
  createdAt: string;
  user?: { name?: string; email?: string };
};

type SellerUser = {
  _id: string;
  name: string;
  email: string;
  sellerStatus?: string;
  banned?: boolean;
  businessName?: string;
};

export default function AdminSellers() {
  const toast = useToast();
  const [apps, setApps] = useState<SellerApplication[]>([]);
  const [filter, setFilter] = useState('');
  const [users, setUsers] = useState<SellerUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [pendingIds, setPendingIds] = useState<Record<string, boolean>>({});
  const [rejectTarget, setRejectTarget] = useState<SellerApplication | null>(null);
  const [banTarget, setBanTarget] = useState<SellerUser | null>(null);
  const [busy, setBusy] = useState(false);

  const hasLoadedRef = useRef(false);
  const reqIdRef = useRef(0);
  const filterRef = useRef(filter);
  filterRef.current = filter;

  const load = useCallback(async (f = filterRef.current, silent = false) => {
    const reqId = ++reqIdRef.current;
    if (!hasLoadedRef.current && !silent) setLoading(true);
    if (!silent) setErr('');
    try {
      const j = await apiFetch(`/seller-applications${f ? `?status=${f}` : ''}`);
      if (reqId !== reqIdRef.current) return;
      setApps(Array.isArray(j.data) ? j.data : []);
      hasLoadedRef.current = true;
      setErr('');
    } catch (e) {
      if (reqId !== reqIdRef.current) return;
      if (!silent || !hasLoadedRef.current) {
        setErr((e as Error).message || 'Could not load seller applications.');
      }
    } finally {
      if (reqId === reqIdRef.current) setLoading(false);
    }
  }, []);

  const loadSellers = useCallback(async () => {
    try {
      const j = await apiFetch('/users?role=seller');
      setUsers(Array.isArray(j.data) ? j.data : []);
    } catch {}
  }, []);

  useEffect(() => {
    void load('');
    void loadSellers();
  }, [load, loadSellers]);

  useRealtimeSync(['sellerApplication:updated', 'user:updated'], () => {
    void load(filterRef.current, true);
    void loadSellers();
  });

  async function decide(id: string, status: string) {
    if (pendingIds[id]) return;
    setPendingIds((prev) => ({ ...prev, [id]: true }));
    try {
      await apiFetch(`/seller-applications/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      reqIdRef.current += 1;
      setApps((prev) => {
        if (filterRef.current && filterRef.current !== status) {
          return prev.filter((a) => a._id !== id);
        }
        return prev.map((a) => (a._id === id ? { ...a, status } : a));
      });
      broadcastLocalSync('sellerApplication:updated', { entityId: id, status });
      toast(`Application ${status}`);
      void loadSellers();
    } catch (e) {
      toast((e as Error).message, false);
    } finally {
      setPendingIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  }

  async function confirmReject() {
    if (!rejectTarget) return;
    setBusy(true);
    try {
      await decide(rejectTarget._id, 'rejected');
      setRejectTarget(null);
    } finally {
      setBusy(false);
    }
  }

  async function confirmBanToggle() {
    if (!banTarget) return;
    setBusy(true);
    try {
      await apiFetch(`/users/${banTarget._id}/ban`, {
        method: 'PATCH',
        body: JSON.stringify({ banned: !banTarget.banned }),
      });
      toast(banTarget.banned ? 'Seller unbanned' : 'Seller suspended');
      setBanTarget(null);
      void loadSellers();
    } catch (e) {
      toast((e as Error).message, false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Shell
      title="Manage Sellers"
      description="Review seller applications and oversee active seller accounts."
      links={adminLinks}
      guard={(m) => m.role === 'admin'}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-900">Seller Applications</h2>
        <div className="flex flex-wrap gap-1.5">
          {['', 'pending', 'approved', 'rejected'].map((s) => (
            <button
              key={s || 'all'}
              onClick={() => {
                setFilter(s);
                void load(s);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                filter === s
                  ? 'bg-brand-700 text-white shadow-sm'
                  : 'border border-stone-200 bg-white text-slate-700 hover:border-brand-300'
              }`}
            >
              {s || 'All'}
            </button>
          ))}
        </div>
      </div>

      {err && (
        <div className="mb-4">
          <ErrorBox msg={err} />
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="card h-28 animate-pulse bg-stone-100" />
          ))}
        </div>
      ) : apps.length ? (
        <div className="space-y-3">
          {apps.map((a) => (
            <div key={a._id} className="card p-5 transition-colors hover:border-brand-200">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-slate-900">
                    {a.businessName}{' '}
                    <span className="text-sm font-normal text-stone-400">
                      by {a.user?.name} ({a.user?.email})
                    </span>
                  </p>
                  {a.businessDescription && (
                    <p className="mt-1 text-sm text-stone-600">{a.businessDescription}</p>
                  )}
                  <p className="mt-1.5 text-xs text-stone-400">
                    {a.phone} • {a.address} • {fmtDate(a.createdAt)}
                  </p>
                </div>
                <Badge>{a.status}</Badge>
              </div>
              {a.status === 'pending' && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    disabled={Boolean(pendingIds[a._id])}
                    className="btn-primary btn-sm disabled:opacity-50"
                    onClick={() => void decide(a._id, 'approved')}
                  >
                    <CheckCircle2 size={14} /> Approve
                  </button>
                  <button
                    disabled={Boolean(pendingIds[a._id])}
                    className="btn-ghost btn-sm !text-red-600 hover:!bg-red-50 disabled:opacity-50"
                    onClick={() => setRejectTarget(a)}
                  >
                    <XCircle size={14} /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <Empty msg="No seller applications match this filter." />
      )}

      <h2 className="mb-3 mt-10 text-lg font-bold text-slate-900">All Sellers</h2>
      {users.length ? (
        <div className="space-y-2">
          {users.map((u) => (
            <div
              key={u._id}
              className="card flex flex-wrap items-center justify-between gap-3 p-4 transition hover:border-brand-200"
            >
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">
                  {u.businessName || u.name || u.email}
                </p>
                <p className="truncate text-xs text-stone-400">{u.email}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{u.sellerStatus || 'none'}</Badge>
                {u.banned && <span className="badge bg-red-600 text-white">banned</span>}
                <a className="btn-ghost btn-sm" href={`/dashboard/admin/listings?seller=${u._id}`}>
                  Listings
                </a>
                <a
                  className="btn-ghost btn-sm"
                  href={`/dashboard/admin/orders?search=${encodeURIComponent(u.email)}`}
                >
                  Sales
                </a>
                <button
                  className={`btn-sm ${
                    u.banned ? 'btn-outline' : 'btn-ghost !text-red-600 hover:!bg-red-50'
                  }`}
                  onClick={() => setBanTarget(u)}
                >
                  {u.banned ? 'Unban' : 'Suspend/Ban'}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Empty msg="No seller accounts found." />
      )}

      <ConfirmDialog
        open={Boolean(rejectTarget)}
        title="Reject seller application?"
        description={`Reject the application for "${rejectTarget?.businessName || 'this business'}"? The applicant can re-apply later if needed.`}
        confirmLabel="Reject application"
        tone="danger"
        busy={busy}
        onConfirm={() => void confirmReject()}
        onCancel={() => !busy && setRejectTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(banTarget)}
        title={banTarget?.banned ? 'Unban seller account?' : 'Suspend seller account?'}
        description={
          banTarget?.banned
            ? `Restore access for ${banTarget.businessName || banTarget.name}?`
            : `Suspend ${banTarget?.businessName || banTarget?.name || 'this seller'} from managing listings and orders?`
        }
        confirmLabel={banTarget?.banned ? 'Unban seller' : 'Suspend seller'}
        tone={banTarget?.banned ? 'primary' : 'danger'}
        busy={busy}
        onConfirm={() => void confirmBanToggle()}
        onCancel={() => !busy && setBanTarget(null)}
      />
    </Shell>
  );
}
