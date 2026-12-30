'use client';

import { useCallback, useEffect, useState } from 'react';
import Shell, { userLinks } from '@/components/DashboardShell';
import { apiFetch, fmtDate } from '@/lib/api';
import { Empty, ErrorBox, Stars } from '@/components/ui';
import { StaggerGroup, StaggerItem } from '@/components/motion';
import { useRealtimeSync } from '@/lib/realtime';

type ReviewItem = {
  _id: string;
  rating: number;
  comment: string;
  createdAt: string;
  listing?: { title?: string };
};

export default function MyReviews() {
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const load = useCallback(() => {
    apiFetch('/reviews/mine')
      .then((j) => {
        setItems(Array.isArray(j.data) ? j.data : []);
        setErr('');
      })
      .catch((e) => setErr((e as Error).message || 'Could not load reviews.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useRealtimeSync(['review:updated'], load);

  return (
    <Shell
      title="My Reviews"
      description="Feedback you have shared on delivered orders."
      links={userLinks}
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
            <div key={i} className="card h-24 animate-pulse bg-stone-100" />
          ))}
        </div>
      ) : items.length ? (
        <StaggerGroup className="space-y-3">
          {items.map((r) => (
            <StaggerItem key={r._id}>
              <div className="card p-4 transition hover:border-brand-200 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-slate-900">{r.listing?.title || 'Listing'}</p>
                  <Stars rating={r.rating} size={14} />
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">{r.comment}</p>
                <p className="mt-2 text-xs text-stone-400">{fmtDate(r.createdAt)}</p>
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>
      ) : (
        <Empty msg="No reviews yet. Reviews unlock after an order is delivered (one per order)." />
      )}
    </Shell>
  );
}
