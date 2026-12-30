'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Eye, ExternalLink, Package, Pencil, PlusCircle, Trash2 } from 'lucide-react';
import Shell, { sellerLinks } from '@/components/DashboardShell';
import ConfirmDialog from '@/components/ConfirmDialog';
import { apiFetch, fmtBDT } from '@/lib/api';
import { Badge, Empty, ErrorBox } from '@/components/ui';
import { useToast } from '@/components/toast';
import { broadcastLocalSync, useRealtimeSync } from '@/lib/realtime';

type SellerListing = {
  _id: string;
  slug?: string;
  title: string;
  price: number;
  stock?: number;
  status: string;
  views: number;
  salesCount: number;
  images?: string[];
  category?: { name?: string };
};

export default function MyListings() {
  const toast = useToast();
  const [items, setItems] = useState<SellerListing[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [err, setErr] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<SellerListing | null>(null);
  const [deleting, setDeleting] = useState(false);

  const hasLoadedRef = useRef(false);
  const reqIdRef = useRef(0);

  const load = useCallback(async (silent = false) => {
    const reqId = ++reqIdRef.current;
    if (!hasLoadedRef.current && !silent) setInitialLoading(true);
    if (!silent) setErr('');
    try {
      const j = await apiFetch('/listings/mine');
      if (reqId !== reqIdRef.current) return;
      setItems(Array.isArray(j.data) ? j.data : []);
      hasLoadedRef.current = true;
      setErr('');
    } catch (e) {
      if (reqId !== reqIdRef.current) return;
      if (!silent || !hasLoadedRef.current) {
        setErr((e as Error).message || 'Could not load your listings.');
      }
    } finally {
      if (reqId === reqIdRef.current) setInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Live updates when Admin approves/rejects/removes or a Buyer purchases (stock & salesCount).
  useRealtimeSync(['listing:updated', 'order:updated'], () => {
    void load(true);
  });

  async function confirmDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await apiFetch(`/listings/${deleteTarget._id}`, { method: 'DELETE' });
      reqIdRef.current += 1;
      setItems((prev) =>
        prev.map((item) =>
          item._id === deleteTarget._id ? { ...item, status: 'removed' } : item
        )
      );
      broadcastLocalSync('listing:updated', {
        entityId: deleteTarget._id,
        status: 'removed',
        action: 'removed',
      });
      toast('Listing removed');
      setDeleteTarget(null);
    } catch (e) {
      toast((e as Error).message, false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Shell
      title="My Listings"
      description={
        initialLoading
          ? 'Loading inventory…'
          : `${items.length} listing${items.length === 1 ? '' : 's'} total`
      }
      actions={
        <Link href="/dashboard/seller/listings/new" className="btn-primary btn-sm">
          <PlusCircle size={15} /> New Listing
        </Link>
      }
      links={sellerLinks}
      guard={(m) => m.role === 'seller' && m.sellerStatus === 'approved'}
    >
      {err && (
        <div className="mb-4">
          <ErrorBox msg={err} />
        </div>
      )}

      {initialLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card h-24 animate-pulse bg-stone-100" />
          ))}
        </div>
      ) : items.length ? (
        <div className="space-y-3">
          {items.map((l) => {
            const isSoldOut = l.status === 'sold' || (typeof l.stock === 'number' && l.stock <= 0);
            const lowStock = !isSoldOut && typeof l.stock === 'number' && l.stock <= 3;
            const stockCount = typeof l.stock === 'number' ? l.stock : isSoldOut ? 0 : 1;
            const img =
              l.images?.[0] ||
              'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400';
            return (
              <div
                key={l._id}
                className="card flex flex-col gap-4 p-4 transition-colors hover:border-brand-200 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <img
                    src={img}
                    alt={l.title}
                    className="h-16 w-20 shrink-0 rounded-xl border border-stone-200 bg-white object-contain p-1"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{l.title}</p>
                    <p className="mt-0.5 text-sm font-extrabold text-brand-700">
                      {fmtBDT(l.price)}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
                      <span className="inline-flex items-center gap-1">
                        <Eye size={12} /> {l.views} views
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          isSoldOut
                            ? 'text-red-600'
                            : lowStock
                              ? 'text-amber-700'
                              : 'text-stone-500'
                        }`}
                      >
                        <Package size={12} /> {stockCount} in stock
                      </span>
                      <span>{l.salesCount} sold</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <Badge>{l.status}</Badge>
                  {l.status === 'approved' && isSoldOut && (
                    <span className="badge bg-slate-900 text-white">sold out</span>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    <Link
                      href={`/listings/${l.slug || l._id}`}
                      prefetch={true}
                      className="btn-ghost btn-sm"
                    >
                      <ExternalLink size={13} /> View
                    </Link>
                    <Link
                      href={`/dashboard/seller/listings/${l._id}/edit`}
                      className="btn-outline btn-sm"
                    >
                      <Pencil size={13} /> Edit
                    </Link>
                    <button
                      className="btn-ghost btn-sm !text-red-600 hover:!bg-red-50"
                      onClick={() => setDeleteTarget(l)}
                    >
                      <Trash2 size={13} /> Remove
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Empty msg="No listings yet. Create your first listing — it will be pending until an admin approves it." />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove listing?"
        description={`"${deleteTarget?.title || 'This listing'}" will be removed from the marketplace. Past orders and order history are preserved.`}
        confirmLabel="Remove listing"
        tone="danger"
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </Shell>
  );
}
