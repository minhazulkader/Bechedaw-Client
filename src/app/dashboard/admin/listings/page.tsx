'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Search, Star, Trash2, XCircle } from 'lucide-react';
import Shell, { adminLinks } from '@/components/DashboardShell';
import ConfirmDialog from '@/components/ConfirmDialog';
import { apiFetch, fmtBDT } from '@/lib/api';
import { Badge, Empty, ErrorBox } from '@/components/ui';
import { useToast } from '@/components/toast';
import { StaggerGroup, StaggerItem } from '@/components/motion';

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
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [removeTarget, setRemoveTarget] = useState<AdminListing | null>(null);
  const [removing, setRemoving] = useState(false);

  async function load(s = status, search = q, srt = sort) {
    setLoading(true);
    setErr('');
    try {
      const p = new URLSearchParams();
      if (s) p.set('status', s);
      if (search) p.set('search', search);
      if (srt) p.set('sort', srt);
      const sellerId =
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('seller') : null;
      if (sellerId) p.set('seller', sellerId);
      const j = await apiFetch(`/listings/admin/all?${p}`);
      setItems(Array.isArray(j.data) ? j.data : []);
    } catch (e) {
      setErr((e as Error).message || 'Could not load listings.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function act(id: string, body: object) {
    try {
      await apiFetch(`/listings/${id}/admin`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
      toast('Listing updated');
      void load();
    } catch (e) {
      toast((e as Error).message, false);
    }
  }

  async function confirmRemove() {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      await act(removeTarget._id, { status: 'removed' });
      setRemoveTarget(null);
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
      <div className="mb-5 flex flex-wrap gap-2">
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
              setQ(e.target.value);
              void load(status, e.target.value, sort);
            }}
          />
        </div>
        <select
          aria-label="Filter by status"
          className="input sm:!w-44"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            void load(e.target.value, q, sort);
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
            setSort(e.target.value);
            void load(status, q, e.target.value);
          }}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
          <option value="popular">Most viewed</option>
        </select>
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
        <StaggerGroup className="space-y-3">
          {items.map((l) => (
            <StaggerItem key={l._id}>
              <div className="card flex flex-wrap items-center justify-between gap-3 p-4 transition hover:border-brand-200">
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
                    className="btn-outline btn-sm"
                    onClick={() => void act(l._id, { status: 'approved' })}
                  >
                    <CheckCircle2 size={13} /> Approve
                  </button>
                  <button
                    className="btn-ghost btn-sm"
                    onClick={() => void act(l._id, { status: 'rejected' })}
                  >
                    <XCircle size={13} /> Reject
                  </button>
                  <button
                    className="btn-ghost btn-sm"
                    onClick={() => void act(l._id, { featured: !l.featured })}
                  >
                    <Star size={13} /> {l.featured ? 'Unfeature' : 'Feature'}
                  </button>
                  <button
                    className="btn-ghost btn-sm !text-red-600 hover:!bg-red-50"
                    onClick={() => setRemoveTarget(l)}
                  >
                    <Trash2 size={13} /> Remove
                  </button>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>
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
