'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Heart, ShoppingBag, Wallet } from 'lucide-react';
import Shell, { userLinks } from '@/components/DashboardShell';
import { apiFetch, fmtBDT, fmtDate } from '@/lib/api';
import { Empty, Badge, ErrorBox, Stars } from '@/components/ui';
import { AnimatedNumber, StaggerGroup, StaggerItem } from '@/components/motion';
import { useRealtimeSync } from '@/lib/realtime';

type S = {
  totalOrders: number;
  totalSpent: number;
  wishlistCount: number;
  recentOrders: {
    _id: string;
    amount: number;
    orderStatus: string;
    paymentStatus: string;
    createdAt: string;
    listing?: { title?: string };
  }[];
  recentReviews: { _id: string; rating: number; comment: string }[];
};

function MetricCard({
  icon: Icon,
  label,
  value,
  tone = 'bg-brand-50 text-brand-700',
}: {
  icon: React.ElementType;
  label: string;
  value: React.ReactNode;
  tone?: string;
}) {
  return (
    <div className="card flex h-full items-start justify-between gap-3 p-5 transition hover:border-brand-200 hover:shadow-md">
      <div className="min-w-0">
        <p className="text-sm font-medium text-stone-500">{label}</p>
        <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900">{value}</p>
      </div>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        <Icon size={18} />
      </span>
    </div>
  );
}

export default function UserHome() {
  const [s, setS] = useState<S | null>(null);
  const [err, setErr] = useState('');
  const reqIdRef = useRef(0);

  const load = useCallback(() => {
    const reqId = ++reqIdRef.current;
    apiFetch('/dashboard/user')
      .then((j) => {
        if (reqId !== reqIdRef.current) return;
        setS(j.data);
        setErr('');
      })
      .catch((e) => {
        if (reqId !== reqIdRef.current) return;
        setErr((e as Error).message || 'Could not load dashboard stats.');
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useRealtimeSync(['order:updated', 'payment:updated', 'wishlist:updated', 'review:updated'], load);

  return (
    <Shell
      title="Buyer Overview"
      description="Track your orders, saved items, and marketplace reviews."
      actions={
        <Link href="/listings" className="btn-primary btn-sm">
          Browse Listings <ArrowRight size={14} />
        </Link>
      }
      links={userLinks}
      guard={() => true}
    >
      {err && <ErrorBox msg={err} />}
      {s ? (
        <>
          <StaggerGroup className="grid gap-4 sm:grid-cols-3">
            <StaggerItem className="h-full">
              <MetricCard
                icon={ShoppingBag}
                label="Total Orders"
                value={<AnimatedNumber value={s.totalOrders} />}
              />
            </StaggerItem>
            <StaggerItem className="h-full">
              <MetricCard
                icon={Wallet}
                label="Total Spent"
                value={<AnimatedNumber value={s.totalSpent} format={fmtBDT} />}
                tone="bg-amber-50 text-amber-700"
              />
            </StaggerItem>
            <StaggerItem className="h-full">
              <MetricCard
                icon={Heart}
                label="Wishlist Items"
                value={<AnimatedNumber value={s.wishlistCount} />}
                tone="bg-rose-50 text-rose-600"
              />
            </StaggerItem>
          </StaggerGroup>

          <div className="mb-3 mt-8 flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">Recent Orders</h2>
            <Link
              href="/dashboard/user/orders"
              className="text-sm font-semibold text-brand-700 hover:underline"
            >
              View all orders →
            </Link>
          </div>
          {s.recentOrders.length ? (
            <StaggerGroup className="space-y-3">
              {s.recentOrders.map((o) => (
                <StaggerItem key={o._id}>
                  <Link
                    href={`/dashboard/user/orders/${o._id}`}
                    className="card flex flex-wrap items-center justify-between gap-3 p-4 transition hover:border-brand-200 hover:shadow-md"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-slate-900">
                        {o.listing?.title || 'Order'}
                      </p>
                      <p className="mt-0.5 text-xs text-stone-400">{fmtDate(o.createdAt)}</p>
                    </div>
                    <p className="font-bold text-brand-700">{fmtBDT(o.amount)}</p>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge>{o.orderStatus}</Badge>
                      <Badge>{o.paymentStatus}</Badge>
                    </div>
                  </Link>
                </StaggerItem>
              ))}
            </StaggerGroup>
          ) : (
            <Empty msg="No orders yet. Browse listings to make your first purchase." />
          )}

          <div className="mb-3 mt-8 flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">Recent Reviews</h2>
            <Link
              href="/dashboard/user/reviews"
              className="text-sm font-semibold text-brand-700 hover:underline"
            >
              View all →
            </Link>
          </div>
          {s.recentReviews.length ? (
            <div className="space-y-3">
              {s.recentReviews.map((r) => (
                <div key={r._id} className="card flex flex-wrap items-start gap-2.5 p-4 text-sm">
                  <Stars rating={r.rating} size={14} />
                  <p className="min-w-0 flex-1 text-slate-700">{r.comment}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="card p-6 text-center text-sm text-stone-500">
              No reviews yet. Reviews unlock after an order is delivered.
            </div>
          )}
        </>
      ) : (
        !err && (
          <div className="grid gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="card h-24 animate-pulse bg-stone-100" />
            ))}
          </div>
        )
      )}
    </Shell>
  );
}
