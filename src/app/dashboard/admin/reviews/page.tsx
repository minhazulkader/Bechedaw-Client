'use client';

import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import Shell, { adminLinks } from '@/components/DashboardShell';
import ConfirmDialog from '@/components/ConfirmDialog';
import { apiFetch } from '@/lib/api';
import { Empty, ErrorBox, Stars } from '@/components/ui';
import { useToast } from '@/components/toast';
import { StaggerGroup, StaggerItem } from '@/components/motion';

type AdminReview = {
  _id: string;
  rating: number;
  comment: string;
  buyer?: { name?: string; email?: string };
  listing?: { title?: string };
};

export default function AdminReviews() {
  const toast = useToast();
  const [items, setItems] = useState<AdminReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AdminReview | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    setLoading(true);
    setErr('');
    try {
      const j = await apiFetch('/reviews/admin/all');
      setItems(Array.isArray(j.data) ? j.data : []);
    } catch (e) {
      setErr((e as Error).message || 'Could not load reviews.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/reviews/${deleteTarget._id}`, { method: 'DELETE' });
      toast('Review removed');
      setDeleteTarget(null);
      void load();
    } catch (e) {
      toast((e as Error).message, false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Shell
      title="Manage Reviews"
      description="Moderate buyer reviews submitted across delivered orders."
      links={adminLinks}
      guard={(m) => m.role === 'admin'}
    >
      {err && (
        <div className="mb-4">
          <ErrorBox msg={err} />
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card h-24 animate-pulse bg-stone-100" />
          ))}
        </div>
      ) : items.length ? (
        <StaggerGroup className="space-y-3">
          {items.map((r) => (
            <StaggerItem key={r._id}>
              <div className="card flex flex-wrap items-start justify-between gap-3 p-4 transition hover:border-brand-200 sm:p-5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-900">
                      {r.listing?.title || 'Listing'}
                    </p>
                    <Stars rating={r.rating} size={14} />
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{r.comment}</p>
                  <p className="mt-1.5 text-xs text-stone-400">
                    by {r.buyer?.name} ({r.buyer?.email})
                  </p>
                </div>
                <button
                  className="btn-ghost btn-sm h-fit !text-red-600 hover:!bg-red-50"
                  onClick={() => setDeleteTarget(r)}
                >
                  <Trash2 size={14} /> Remove
                </button>
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>
      ) : (
        <Empty msg="No reviews yet." />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove review?"
        description="This review will be permanently removed from the listing and platform."
        confirmLabel="Remove review"
        tone="danger"
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </Shell>
  );
}
