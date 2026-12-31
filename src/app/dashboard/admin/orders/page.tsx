'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Eye, Search, X } from 'lucide-react';
import Shell, { adminLinks } from '@/components/DashboardShell';
import ConfirmDialog from '@/components/ConfirmDialog';
import OrderTrackingTimeline from '@/components/OrderTrackingTimeline';
import { apiFetch, fmtBDT, fmtDate } from '@/lib/api';
import { openOrderInvoice } from '@/lib/invoice';
import { Badge, Empty, ErrorBox } from '@/components/ui';
import { useToast } from '@/components/toast';
import { StaggerGroup, StaggerItem } from '@/components/motion';
import { broadcastLocalSync, useRealtimeSync } from '@/lib/realtime';

export default function AdminOrders() {
  const toast = useToast();
  const [items, setItems] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [os, setOs] = useState('');
  const [ps, setPs] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);
  const [refundTarget, setRefundTarget] = useState<any | null>(null);
  const [refunding, setRefunding] = useState(false);
  const [detailOrder, setDetailOrder] = useState<any | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const hasLoadedRef = useRef(false);
  const reqIdRef = useRef(0);
  const filtersRef = useRef({ q: '', os: '', ps: '', from: '', to: '' });
  filtersRef.current = { q, os, ps, from, to };

  const load = useCallback(async (search = filtersRef.current.q, orderStatus = filtersRef.current.os, paymentStatus = filtersRef.current.ps, f = filtersRef.current.from, t = filtersRef.current.to, silent = false) => {
    const reqId = ++reqIdRef.current;
    if (!hasLoadedRef.current && !silent) setLoading(true);
    if (!silent) setErr('');
    try {
      const p = new URLSearchParams();
      if (search) p.set('search', search);
      if (orderStatus) p.set('orderStatus', orderStatus);
      if (paymentStatus) p.set('paymentStatus', paymentStatus);
      if (f) p.set('from', f);
      if (t) p.set('to', t);
      const j = await apiFetch(`/orders/admin/all?${p}`);
      if (reqId !== reqIdRef.current) return;
      setItems(Array.isArray(j.data) ? j.data : []);
      hasLoadedRef.current = true;
      setErr('');
    } catch (e) {
      if (reqId !== reqIdRef.current) return;
      if (!silent || !hasLoadedRef.current) {
        setErr((e as Error).message || 'Could not load orders.');
      }
    } finally {
      if (reqId === reqIdRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initQ =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('search') || '' : '';
    if (initQ) setQ(initQ);
    void load(initQ, '', '', '', '');
  }, [load]);

  useRealtimeSync(['order:updated', 'payment:updated'], () => {
    const f = filtersRef.current;
    void load(f.q, f.os, f.ps, f.from, f.to, true);
  });

  async function confirmRefund() {
    if (!refundTarget || refunding) return;
    setRefunding(true);
    try {
      await apiFetch(`/orders/${refundTarget._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ refundRequested: false, paymentStatus: 'refunded', orderStatus: 'cancelled' }),
      });
      reqIdRef.current += 1;
      setItems((prev) =>
        prev.map((o) =>
          o._id === refundTarget._id
            ? { ...o, refundRequested: false, paymentStatus: 'refunded', orderStatus: 'cancelled' }
            : o
        )
      );
      broadcastLocalSync('order:updated', { entityId: refundTarget._id, orderStatus: 'cancelled', paymentStatus: 'refunded' });
      toast('Order marked refunded/cancelled (issue Stripe refund manually in Dashboard)');
      setRefundTarget(null);
    } catch (e) {
      toast((e as Error).message, false);
    } finally {
      setRefunding(false);
    }
  }

  useEffect(() => {
    if (!detailOrder) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDetailOrder(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [detailOrder]);

  async function openDetails(order: any) {
    setDetailOrder(order);
    setDetailLoading(true);
    try {
      const j = await apiFetch(`/orders/${order._id}`);
      if (j?.data) setDetailOrder(j.data);
    } catch {
      // Keep the row summary already visible if refresh fails.
    } finally {
      setDetailLoading(false);
    }
  }

  function clearFilters() {
    setQ('');
    setOs('');
    setPs('');
    setFrom('');
    setTo('');
    void load('', '', '', '', '');
  }

  return (
    <Shell
      title="Manage Orders"
      description="Filter platform orders by status or date range and handle refund requests."
      links={adminLinks}
      guard={(m) => m.role === 'admin'}
    >
      <div className="mb-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
        <div className="relative sm:col-span-2 lg:col-span-4">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
          />
          <input
            className="input !pl-10"
            placeholder="Search order ID, buyer or seller…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              void load(e.target.value, os, ps, from, to);
            }}
          />
        </div>
        <select
          className="input lg:col-span-4"
          aria-label="Filter by order status"
          value={os}
          onChange={(e) => {
            setOs(e.target.value);
            void load(q, e.target.value, ps, from, to);
          }}
        >
          <option value="">All order statuses</option>
          {['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          className="input lg:col-span-4"
          aria-label="Filter by payment status"
          value={ps}
          onChange={(e) => {
            setPs(e.target.value);
            void load(q, os, e.target.value, from, to);
          }}
        >
          <option value="">All payment statuses</option>
          {['pending', 'paid', 'failed', 'refunded'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <input
          type="date"
          aria-label="From date"
          className="input lg:col-span-3"
          value={from}
          onChange={(e) => {
            setFrom(e.target.value);
            void load(q, os, ps, e.target.value, to);
          }}
        />
        <input
          type="date"
          aria-label="To date"
          className="input lg:col-span-3"
          value={to}
          onChange={(e) => {
            setTo(e.target.value);
            void load(q, os, ps, from, e.target.value);
          }}
        />
      </div>
      {(q || os || ps || from || to) && (
        <button className="btn-ghost mb-4 !py-1.5 text-xs" onClick={clearFilters}>
          Clear filters
        </button>
      )}

      {err && <ErrorBox msg={err} />}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card h-24 animate-pulse bg-stone-100" />
          ))}
        </div>
      ) : items.length ? (
        <StaggerGroup className="space-y-3">
          {items.map((o) => (
            <StaggerItem key={o._id}>
              <div className="card flex flex-wrap items-center justify-between gap-3 p-4 transition-colors hover:border-brand-200">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">{o.listing?.title || 'Order'}</p>
                  <p className="font-mono text-xs text-stone-400">
                    Order {String(o._id).slice(-8)} • Buyer {o.buyer?.name} • Seller{' '}
                    {o.seller?.businessName || o.seller?.name} • {fmtDate(o.createdAt)}
                  </p>
                  <p className="mt-1 text-xs text-stone-400">Ship to: {o.shippingAddress || '—'}</p>
                </div>
                <p className="font-bold text-brand-700">{fmtBDT(o.amount)}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>{o.orderStatus}</Badge>
                  <Badge>{o.paymentStatus}</Badge>
                  <button
                    type="button"
                    className="btn-outline btn-sm"
                    onClick={() => void openDetails(o)}
                  >
                    <Eye size={14} /> Details
                  </button>
                  {o.refundRequested && (
                    <>
                      <span className="badge bg-orange-100 text-orange-800">refund requested</span>
                      <button className="btn-ghost btn-sm" onClick={() => setRefundTarget(o)}>
                        Handle Refund
                      </button>
                    </>
                  )}
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>
      ) : (
        <Empty msg="No orders match." />
      )}

      <ConfirmDialog
        open={Boolean(refundTarget)}
        title="Mark order refunded & cancelled?"
        description={`This updates order ${refundTarget ? String(refundTarget._id).slice(-8) : ''} in Bechedaw only — it does NOT issue an automatic Stripe refund. Remember to refund the payment manually in your Stripe Dashboard.`}
        confirmLabel="Mark refunded (DB only)"
        tone="danger"
        busy={refunding}
        onConfirm={() => void confirmRefund()}
        onCancel={() => !refunding && setRefundTarget(null)}
      />

      {detailOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-order-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={() => setDetailOrder(null)}
        >
          <div
            className="card max-h-[90vh] w-full max-w-lg overflow-y-auto p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-4">
              <div className="min-w-0">
                <h2 id="admin-order-detail-title" className="text-lg font-bold text-slate-900">
                  {detailOrder.listing?.title || 'Order Details'}
                </h2>
                <p className="mt-0.5 font-mono text-xs text-stone-400">
                  Order ID: {detailOrder._id}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close order details"
                onClick={() => setDetailOrder(null)}
                className="rounded-lg p-1.5 text-stone-500 transition-colors hover:bg-stone-100 hover:text-slate-900"
              >
                <X size={18} />
              </button>
            </div>

            {detailOrder.listing?.images?.[0] && (
              <div className="mt-4 overflow-hidden rounded-xl border border-stone-200 bg-white">
                <img
                  src={detailOrder.listing.images[0]}
                  alt={detailOrder.listing.title || 'Order item'}
                  className="h-44 w-full object-contain p-2"
                />
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                <Badge>{detailOrder.orderStatus}</Badge>
                <Badge>{detailOrder.paymentStatus}</Badge>
                {detailOrder.refundRequested && (
                  <span className="badge bg-orange-100 text-orange-800">refund requested</span>
                )}
              </div>
              <p className="text-xl font-extrabold text-brand-700">{fmtBDT(detailOrder.amount)}</p>
            </div>

            <OrderTrackingTimeline status={detailOrder.orderStatus} />

            <dl className="mt-4 grid gap-3 rounded-xl bg-stone-50 p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-stone-400">
                  Buyer
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {detailOrder.buyer?.name || '—'}
                  {detailOrder.buyer?.email ? ` (${detailOrder.buyer.email})` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-stone-400">
                  Seller
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {detailOrder.seller?.businessName || detailOrder.seller?.name || '—'}
                  {detailOrder.seller?.email ? ` (${detailOrder.seller.email})` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-stone-400">
                  Shipping Address
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {detailOrder.shippingAddress || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-stone-400">
                  Phone &amp; Date
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {detailOrder.phone || '—'} • {fmtDate(detailOrder.createdAt)}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-stone-400">
                {detailLoading ? 'Refreshing latest order details…' : 'Live order record'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="btn-outline btn-sm"
                  onClick={() => {
                    const ok = openOrderInvoice(detailOrder);
                    if (!ok) toast('Please allow pop-ups to open and print the invoice.', false);
                  }}
                >
                  <Download size={14} /> Invoice / Print
                </button>
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  onClick={() => setDetailOrder(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}