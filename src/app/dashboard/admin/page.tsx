'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clock,
  Package,
  ShoppingBag,
  Store,
  Users,
  Wallet,
} from 'lucide-react';
import Shell, { adminLinks } from '@/components/DashboardShell';
import { apiFetch, fmtBDT } from '@/lib/api';
import { ErrorBox } from '@/components/ui';
import { AnimatedNumber, StaggerGroup, StaggerItem } from '@/components/motion';
import { useRealtimeSync } from '@/lib/realtime';

type S = {
  totalUsers: number;
  totalSellers: number;
  pendingApplications: number;
  approvedSellers: number;
  totalListings: number;
  listingByStatus: { _id: string; count: number }[];
  totalOrders: number;
  revenue: number;
  monthlyOrders: { _id: string; orders: number; revenue: number }[];
  monthlyListings: { _id: string; listings: number }[];
  popularCategories: { name: string; count: number; views: number }[];
  sellerTrend: { _id: string; approved: number }[];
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
        <p className="truncate text-sm font-medium text-stone-500">{label}</p>
        <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900">
          {value}
        </p>
        {sub && <p className="mt-1 text-xs text-stone-400">{sub}</p>}
      </div>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        <Icon size={18} />
      </span>
    </div>
  );
}

function Bars({
  data,
  k,
  label,
  fmt,
}: {
  data: Record<string, any>[];
  k: string;
  label: string;
  fmt?: (n: number) => string;
}) {
  const max = Math.max(1, ...data.map((d) => Number(d[k]) || 0));
  return (
    <div className="card p-5">
      <h3 className="mb-4 font-bold text-slate-900">{label}</h3>
      <div className="flex h-44 items-end gap-3 overflow-x-auto pb-1">
        {data.length ? (
          data.map((d, i) => {
            const val = Number(d[k]) || 0;
            return (
              <div key={i} className="group shrink-0 text-center">
                <div
                  title={`${String(d._id)}: ${fmt ? fmt(val) : val}`}
                  className="mx-auto w-10 rounded-t-xl bg-brand-700 transition-colors duration-150 group-hover:bg-brand-600"
                  style={{ height: `${Math.max(10, Math.round((val / max) * 116))}px` }}
                />
                <p className="mt-1.5 text-[10px] font-semibold text-slate-700">{String(d._id)}</p>
                <p className="text-[10px] text-stone-400">{fmt ? fmt(val) : val}</p>
              </div>
            );
          })
        ) : (
          <p className="my-auto w-full text-center text-sm text-stone-400">No data yet</p>
        )}
      </div>
    </div>
  );
}

export default function AdminHome() {
  const [s, setS] = useState<S | null>(null);
  const [err, setErr] = useState('');
  const reqIdRef = useRef(0);

  const load = useCallback(() => {
    const reqId = ++reqIdRef.current;
    apiFetch('/dashboard/admin')
      .then((j) => {
        if (reqId !== reqIdRef.current) return;
        setS(j.data);
        setErr('');
      })
      .catch((e) => {
        if (reqId !== reqIdRef.current) return;
        setErr((e as Error).message || 'Could not load admin analytics.');
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useRealtimeSync(
    ['listing:updated', 'order:updated', 'payment:updated', 'sellerApplication:updated', 'user:updated'],
    load
  );

  return (
    <Shell
      title="Admin Overview"
      description="Platform-wide users, seller approvals, listings, orders, and verified BDT revenue."
      links={adminLinks}
      guard={(m) => m.role === 'admin'}
    >
      {err && <ErrorBox msg={err} />}
      {s ? (
        <>
          <StaggerGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StaggerItem className="h-full">
              <MetricCard
                icon={Users}
                label="Total Users"
                value={<AnimatedNumber value={s.totalUsers} />}
              />
            </StaggerItem>
            <StaggerItem className="h-full">
              <MetricCard
                icon={Store}
                label="Sellers"
                value={<AnimatedNumber value={s.totalSellers} />}
                sub={`${s.approvedSellers} approved`}
                tone="bg-sky-50 text-sky-700"
              />
            </StaggerItem>
            <StaggerItem className="h-full">
              <MetricCard
                icon={Clock}
                label="Pending Applications"
                value={<AnimatedNumber value={s.pendingApplications} />}
                tone="bg-amber-50 text-amber-700"
              />
            </StaggerItem>
            <StaggerItem className="h-full">
              <MetricCard
                icon={Package}
                label="Total Listings"
                value={<AnimatedNumber value={s.totalListings} />}
                tone="bg-violet-50 text-violet-700"
              />
            </StaggerItem>
            <StaggerItem className="h-full">
              <MetricCard
                icon={ShoppingBag}
                label="Orders"
                value={<AnimatedNumber value={s.totalOrders} />}
                tone="bg-stone-100 text-stone-700"
              />
            </StaggerItem>
            <StaggerItem className="h-full">
              <MetricCard
                icon={Wallet}
                label="Verified Revenue"
                value={<AnimatedNumber value={s.revenue} format={fmtBDT} />}
              />
            </StaggerItem>
          </StaggerGroup>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <Bars data={s.monthlyOrders} k="orders" label="Orders per Month" />
            <Bars data={s.monthlyListings} k="listings" label="Listings per Month" />
            <Bars data={s.monthlyOrders} k="revenue" label="Revenue per Month" fmt={fmtBDT} />
            <Bars data={s.sellerTrend} k="approved" label="Seller Approvals per Month" />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="card p-5">
              <h3 className="mb-3 font-bold text-slate-900">Listing Status Distribution</h3>
              {s.listingByStatus.length ? (
                s.listingByStatus.map((x) => (
                  <p
                    key={x._id}
                    className="flex justify-between border-b border-stone-100 py-2 text-sm capitalize last:border-0"
                  >
                    <span className="text-slate-700">{x._id}</span>
                    <b className="text-slate-900">{x.count}</b>
                  </p>
                ))
              ) : (
                <p className="text-sm text-stone-400">No listings yet.</p>
              )}
            </div>
            <div className="card p-5">
              <h3 className="mb-3 font-bold text-slate-900">Popular Categories</h3>
              {s.popularCategories.length ? (
                s.popularCategories.map((x) => (
                  <p
                    key={x.name}
                    className="flex justify-between gap-2 border-b border-stone-100 py-2 text-sm last:border-0"
                  >
                    <span className="truncate font-medium text-slate-800">{x.name}</span>
                    <span className="shrink-0 text-stone-500">
                      {x.count} listings • {x.views} views
                    </span>
                  </p>
                ))
              ) : (
                <p className="text-sm text-stone-400">No approved listings yet.</p>
              )}
            </div>
          </div>
        </>
      ) : (
        !err && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card h-24 animate-pulse bg-stone-100" />
            ))}
          </div>
        )
      )}
    </Shell>
  );
}
