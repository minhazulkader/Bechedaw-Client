'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, Search, Star, Trash2, XCircle } from 'lucide-react';
import Shell, { adminLinks } from '@/components/DashboardShell';
import ConfirmDialog from '@/components/ConfirmDialog';
import { apiFetch, fmtBDT } from '@/lib/api';
import { Badge, Empty, ErrorBox } from '@/components/ui';
import { useToast } from '@/components/toast';
import { broadcastLocalSync, useRealtimeSync } from '@/lib/realtime';

type AdminListing = {
  _id: string;
  title: string;
  price: number;
  stock?: number;
  status: string;
  featured?: boolean;
  views: number;
  seller?: { name?: string; email?: string };
  category?: { name?: string };
};

export default function AdminListings() {
  const toast = useToast();
  const [items, setItems] = useState<AdminListing[]>([]);
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('newest');
  const [q, setQ] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState('');
  const [pendingIds, setPendingIds] = useState<Record<string, boolean>>({});
  const [removeTarget, setRemoveTarget] = useState<AdminListing | null>(null);
  const [removing, setRemoving] = useState(false);

  const hasLoadedRef = useRef(false);
  const reqIdRef = useRef(0);
  const filtersRef = useRef({ status: '', q: '', sort: 'newest' });
  filtersRef.current = { status, q, sort };

  const load = useCallback(async (s = filtersRef.current.status, search = filtersRef.current.q, srt = filtersRef.current.sort, silent = false) => {
    const reqId = ++reqIdRef.current;
    if (!hasLoadedRef.current && !silent) {
      setInitialLoading(true);
    } else {
      setRefreshing(true);
    }
    if (!silent) setErr('');
    try {
      const p = new URLSearchParams();
      if (s) p.set('status', s);
      if (search) p.set('search', search);
      if (srt) p.set('sort', srt);
      const sellerId =
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('seller') : null;
      if (sellerId) p.set('seller', sellerId);
      const j = await apiFetch(`/listings/admin/all?${p}`);
      // Ignore stale responses that resolved out of order.
      if (reqId !== reqIdRef.current) return;
      setItems(Array.isArray(j.data) ? j.data : []);
      hasLoadedRef.current = true;
      setErr('');
    } catch (e) {
      if (reqId !== reqIdRef.current) return;
      if (!silent || !hasLoadedRef.current) {
        setErr((e as Error).message || 'Could not load listings.');
      }
    } finally {
      if (reqId === reqIdRef.current) {
        setInitialLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    void load('', '', 'newest');
  }, [load]);

  // Live updates from Seller create/edit/remove, stock changes, or other Admin tabs.
  useRealtimeSync(['listing:updated'], () => {
    const { status: s, q: search, sort: srt } = filtersRef.current;
    void load(s, search, srt, true);
  });

  async function act(id: string, body: { status?: string; featured?: boolean }) {
    if (pendingIds[id]) return false;
    setPendingIds((prev) => ({ ...prev, [id]: true }));
    try {
      const res = await apiFetch(`/listings/${id}/admin`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
      const updated = res.data as AdminListing | undefined;
      // Bump request counter so any older in-flight GET cannot revert this confirmed row update.
      reqIdRef.current += 1;
      if (updated) {
        const activeStatus = filtersRef.current.status;
        setItems((prev) => {
          if (activeStatus && updated.status !== activeStatus) {
            return prev.filter((item) => item._id !== id);
          }
          return prev.map((item) => (item._id === id ? { ...item, ...updated } : item));
        });
      } else {
        void load(filtersRef.current.status, filtersRef.current.q, filtersRef.current.sort, true);
      }
      broadcastLocalSync('listing:updated', {
        entityId: id,
        status: updated?.status ?? body.status,
        featured: updated?.featured ?? body.featured,
        action: 'moderated',
      });
      toast(
        body.status === 'approved'
          ? 'Listing approved'
          : body.status === 'rejected'
            ? 'Listing rejected'
            : body.status === 'removed'
              ? 'Listing removed'
              : 'Listing updated'
      );
      return true;
    } catch (e) {
      toast((e as Error).message, false);
      // Do not mutate local state on failure; existing accurate UI state remains intact.
      return false;
    } finally {
      setPendingIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  }

  async function confirmRemove() {
    if (!removeTarget || removing) return;
    setRemoving(true);
    try {
      const ok = await act(removeTarget._id, { status: 'removed' });
      if (ok) setRemoveTarget(null);
    } finally {
      setRemoving(false);
    }
  }

  return (
    <Shell
      title="Manage Listings"
      description="Approve, reject, feature, or remove marketplace listings."
      links={adminLinks}
      guard={(m) => m.role === 'admin'}
    >
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 sm:max-w-xs">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
          />
          <input
            className="input !pl-10"
            placeholder="Search title…"
            value={q}
            onChange={(e) => {
              const val = e.target.value;
              setQ(val);
              void load(status, val, sort);
            }}
          />
        </div>
        <select
          aria-label="Filter by status"
          className="input sm:!w-44"
          value={status}
          onChange={(e) => {
            const val = e.target.value;
            setStatus(val);
            void load(val, q, sort);
          }}
        >
          <option value="">All statuses</option>
          {['pending', 'approved', 'rejected', 'sold', 'removed'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          className="input sm:!w-48"
          aria-label="Sort listings"
          value={sort}
          onChange={(e) => {
            const val = e.target.value;
            setSort(val);
            void load(status, q, val);
          }}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
          <option value="popular">Most viewed</option>
        </select>
        {refreshing && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500" aria-live="polite">
            <Loader2 size={13} className="animate-spin text-brand-700" /> Syncing…
          </span>
        )}
      </div>

      {err && (
        <div className="mb-4">
          <ErrorBox msg={err} />
        </div>
      )}

      {initialLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card h-20 animate-pulse bg-stone-100" />
          ))}
        </div>
      ) : items.length ? (
        <div className="space-y-3">
          {items.map((l) => {
            const rowBusy = Boolean(pendingIds[l._id]);
            return (
              <div
                key={l._id}
                className={`card flex flex-wrap items-center justify-between gap-3 p-4 transition-colors hover:border-brand-200 ${
                  rowBusy ? 'opacity-75' : ''
                }`}
              >
                <div className="min-w-[200px] flex-1">
                  <p className="font-semibold text-slate-900">{l.title}</p>
                  <p className="mt-0.5 text-xs text-stone-500">
                    {l.seller?.name} • {l.category?.name} • {l.views} views •{' '}
                    <span className="font-semibold text-brand-700">{fmtBDT(l.price)}</span>
                    {typeof l.stock === 'number' ? ` • Stock: ${l.stock}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge>{l.status}</Badge>
                  {l.featured && (
                    <span className="badge bg-amber-400 text-stone-950">featured</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    disabled={rowBusy || l.status === 'approved'}
                    className="btn-outline btn-sm disabled:opacity-50"
                    onClick={() => void act(l._id, { status: 'approved' })}
                  >
                    {rowBusy ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />} Approve
                  </button>
                  <button
                    disabled={rowBusy || l.status === 'rejected'}
                    className="btn-ghost btn-sm disabled:opacity-50"
                    onClick={() => void act(l._id, { status: 'rejected' })}
                  >
                    <XCircle size={13} /> Reject
                  </button>
                  <button
                    disabled={rowBusy}
                    className="btn-ghost btn-sm disabled:opacity-50"
                    onClick={() => void act(l._id, { featured: !l.featured })}
                  >
                    <Star size={13} /> {l.featured ? 'Unfeature' : 'Feature'}
                  </button>
                  <button
                    disabled={rowBusy}
                    className="btn-ghost btn-sm !text-red-600 hover:!bg-red-50 disabled:opacity-50"
                    onClick={() => setRemoveTarget(l)}
                  >
                    <Trash2 size={13} /> Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Empty msg="No listings match your filters." />
      )}

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="Remove listing from marketplace?"
        description={`Mark "${removeTarget?.title || 'this listing'}" as removed? It will no longer appear publicly.`}
        confirmLabel="Remove listing"
        tone="danger"
        busy={removing}
        onConfirm={() => void confirmRemove()}
        onCancel={() => !removing && setRemoveTarget(null)}
      />
    </Shell>
  );
}
