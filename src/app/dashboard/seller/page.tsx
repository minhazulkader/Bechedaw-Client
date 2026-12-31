'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  Package,
  PackageX,
  PlusCircle,
  ShoppingBag,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-react';
import Shell, { sellerLinks } from '@/components/DashboardShell';
import { apiFetch, fmtBDT, fmtDate } from '@/lib/api';
import { Badge, Empty, ErrorBox } from '@/components/ui';
import { AnimatedNumber, StaggerGroup, StaggerItem } from '@/components/motion';
import { useRealtimeSync } from '@/lib/realtime';

type S = {
  byStatus: { _id: string; count: number }[];
  totalListings?: number;
  totalSoldUnits?: number;
  soldOutCount?: number;
  totalOrders: number;
  revenue: number;
  pendingShipments: number;
  monthly: { _id: string; revenue: number; orders: number }[];
  recentOrders: {
    _id: string;
    amount: number;
    orderStatus: string;
    paymentStatus: string;
    createdAt: string;
    buyer?: { name?: string };
    listing?: { title?: string };
  }[];
};

function MetricCard({
  icon: Icon,
  label,
  value,
  sub,
  tone = 'bg-brand-50 text-brand-700',
}: {
  icon: React.ElementType;
  label: string;
  value: React.ReactNode;
  sub?: string;
  tone?: string;
}) {
  return (
    <div className="card flex h-full items-start justify-between gap-3 p-5 transition hover:border-brand-200 hover:shadow-md">
      <div className="min-w-0">
        <p className="text-sm font-medium text-stone-500">{label}</p>
        <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900">{value}</p>
        {sub && <p className="mt-1 text-xs text-stone-400">{sub}</p>}
      </div>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        <Icon size={18} />
      </span>
    </div>
  );
}

export default function SellerHome() {
  const [s, setS] = useState<S | null>(null);
  const [err, setErr] = useState('');
  const reqIdRef = useRef(0);

  const load = useCallback(() => {
    const reqId = ++reqIdRef.current;
    apiFetch('/dashboard/seller')
      .then((j) => {
        if (reqId !== reqIdRef.current) return;
        setS(j.data);
        setErr('');
      })
      .catch((e) => {
        if (reqId !== reqIdRef.current) return;
        setErr((e as Error).message || 'Could not load seller stats.');
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useRealtimeSync(['listing:updated', 'order:updated', 'payment:updated'], load);

  const cnt = (k: string) => s?.byStatus.find((x) => x._id === k)?.count || 0;
  const maxRev = Math.max(1, ...(s?.monthly.map((m) => m.revenue) || [1]));

  return (
    <Shell
      title="Seller Overview"
      description="Manage inventory, monitor verified paid orders, and track monthly sales."
      actions={
        <Link href="/dashboard/seller/listings/new" className="btn-primary btn-sm">
          <PlusCircle size={15} /> New Listing
        </Link>
      }
      links={sellerLinks}
      guard={(m) => m.role === 'seller' && m.sellerStatus === 'approved'}
    >
      {err && <ErrorBox msg={err} />}

      {s ? (
        <>
          <StaggerGroup className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StaggerItem className="h-full">
              <MetricCard
                icon={Package}
                label="Total Listings"
                value={
                  <AnimatedNumber
                    value={s.totalListings ?? s.byStatus.reduce((a, b) => a + b.count, 0)}
                  />
                }
              />
            </StaggerItem>
            <StaggerItem className="h-full">
              <MetricCard
                icon={CheckCircle2}
                label="Active Listings"
                value={<AnimatedNumber value={cnt('approved')} />}
              />
            </StaggerItem>
            <StaggerItem className="h-full">
              <MetricCard
                icon={Clock}
                label="Pending Review"
                value={<AnimatedNumber value={cnt('pending')} />}
                tone="bg-amber-50 text-amber-700"
              />
            </StaggerItem>
            <StaggerItem className="h-full">
              <MetricCard
                icon={PackageX}
                label="Sold Out"
                value={<AnimatedNumber value={s.soldOutCount ?? cnt('sold')} />}
                tone="bg-stone-100 text-stone-600"
              />
            </StaggerItem>
            <StaggerItem className="h-full">
              <MetricCard
                icon={Wallet}
                label="Revenue (Paid)"
                value={<AnimatedNumber value={s.revenue} format={fmtBDT} />}
              />
            </StaggerItem>
            <StaggerItem className="h-full">
              <MetricCard
                icon={TrendingUp}
                label="Units Sold"
                value={<AnimatedNumber value={s.totalSoldUnits ?? 0} />}
                tone="bg-sky-50 text-sky-700"
              />
            </StaggerItem>
            <StaggerItem className="h-full">
              <MetricCard
                icon={ShoppingBag}
                label="Orders Received"
                value={<AnimatedNumber value={s.totalOrders} />}
                tone="bg-violet-50 text-violet-700"
              />
            </StaggerItem>
            <StaggerItem className="h-full">
              <MetricCard
                icon={Truck}
                label="Pending Shipments"
                value={<AnimatedNumber value={s.pendingShipments} />}
                sub="Paid orders ready to ship"
                tone="bg-amber-50 text-amber-700"
              />
            </StaggerItem>
          </StaggerGroup>

          <h2 className="mb-3 mt-8 text-lg font-bold text-slate-900">Monthly Sales Trend</h2>
          <div className="card flex h-52 items-end gap-4 overflow-x-auto p-5">
            {s.monthly.length ? (
              s.monthly.map((m) => (
                <div key={m._id} className="group shrink-0 text-center">
                  <div
                    title={`${m._id}: ${fmtBDT(m.revenue)} (${m.orders} orders)`}
                    className="mx-auto w-12 rounded-t-xl bg-brand-700 transition-all duration-200 group-hover:bg-brand-600"
                    style={{ height: `${Math.max(14, Math.round((m.revenue / maxRev) * 124))}px` }}
                  />
                  <p className="mt-1.5 text-[11px] font-semibold text-slate-700">{m._id}</p>
                  <p className="text-[11px] text-stone-400">{fmtBDT(m.revenue)}</p>
                </div>
              ))
            ) : (
              <p className="my-auto w-full text-center text-sm text-stone-500">
                No verified paid sales yet.
              </p>
            )}
          </div>

          <div className="mb-3 mt-8 flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">Recent Orders</h2>
            <Link
              href="/dashboard/seller/sales"
              className="text-sm font-semibold text-brand-700 hover:underline"
            >
              View all sales →
            </Link>
          </div>
          {s.recentOrders.length ? (
            <div className="space-y-3">
              {s.recentOrders.map((o) => (
                <div
                  key={o._id}
                  className="card flex flex-wrap items-center justify-between gap-3 p-4 transition hover:border-brand-200"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-900">
                      {o.listing?.title || 'Order'}
                    </p>
                    <p className="text-xs text-stone-400">
                      Buyer: {o.buyer?.name || 'Customer'} • {fmtDate(o.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-brand-700">{fmtBDT(o.amount)}</span>
                    <Badge>{o.paymentStatus}</Badge>
                    <Badge>{o.orderStatus}</Badge>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Empty msg="No orders received yet." />
          )}
        </>
      ) : (
        !err && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="card h-24 animate-pulse bg-stone-100" />
            ))}
          </div>
        )
      )}
    </Shell>
  );
}
