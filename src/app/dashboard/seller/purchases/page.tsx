'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, Download, MapPin, PackageCheck, RotateCcw } from 'lucide-react';
import Shell, { sellerLinks } from '@/components/DashboardShell';
import { apiFetch, fmtBDT, fmtDate } from '@/lib/api';
import { Badge, Empty, ErrorBox } from '@/components/ui';
import { useToast } from '@/components/toast';
import { StaggerGroup, StaggerItem } from '@/components/motion';
import { broadcastLocalSync, useRealtimeSync } from '@/lib/realtime';

type O = {
  _id: string;
  amount: number;
  orderStatus: string;
  paymentStatus: string;
  refundRequested?: boolean;
  createdAt: string;
  shippingAddress?: string;
  listing?: { title?: string; images?: string[] };
  seller?: { name?: string; businessName?: string };
};

export default function Purchases() {
  const toast = useToast();
  const [orders, setOrders] = useState<O[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [reviews, setReviews] = useState<Record<string, { rating: number; comment: string }>>({});

  const hasLoadedRef = useRef(false);
  const reqIdRef = useRef(0);

  const load = useCallback(async (silent = false) => {
    const reqId = ++reqIdRef.current;
    if (!hasLoadedRef.current && !silent) setLoading(true);
    if (!silent) setErr('');
    try {
      const j = await apiFetch('/orders/mine');
      if (reqId !== reqIdRef.current) return;
      setOrders(Array.isArray(j.data) ? j.data : []);
      hasLoadedRef.current = true;
      setErr('');
    } catch (e) {
      if (reqId !== reqIdRef.current) return;
      if (!silent || !hasLoadedRef.current) {
        setErr((e as Error).message || 'Could not load purchases.');
      }
    } finally {
      if (reqId === reqIdRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeSync(['order:updated', 'payment:updated'], () => {
    void load(true);
  });

  async function act(id: string, body: object) {
    try {
      const res = await apiFetch(`/orders/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
      reqIdRef.current += 1;
      setOrders((prev) =>
        prev.map((o) =>
          o._id === id
            ? {
                ...o,
                orderStatus: res.data?.orderStatus ?? o.orderStatus,
                paymentStatus: res.data?.paymentStatus ?? o.paymentStatus,
                refundRequested: res.data?.refundRequested ?? o.refundRequested,
              }
            : o
        )
      );
      broadcastLocalSync('order:updated', { entityId: id });
      toast('Order updated');
    } catch (e) {
      toast((e as Error).message, false);
    }
  }

  async function review(o: O) {
    const r = reviews[o._id];
    if (!r?.comment?.trim()) {
      toast('Write a review first', false);
      return;
    }
    try {
      await apiFetch('/reviews', {
        method: 'POST',
        body: JSON.stringify({ orderId: o._id, rating: r.rating || 5, comment: r.comment }),
      });
      toast('Review submitted');
    } catch (e) {
      toast((e as Error).message, false);
    }
  }

  function invoice(o: O) {
    const esc = (v: unknown) =>
      String(v ?? '').replace(/[<>&"']/g, (c) =>
        ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c] || c)
      );
    const w = window.open('', '_blank', 'noopener,noreferrer');
    if (!w) return;
    w.document.write(
      `<!doctype html><html><head><title>Bechedaw Invoice</title><style>body{font-family:Arial;padding:40px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #ddd;padding:8px}</style></head><body><h1>Bechedaw.com</h1><h2>Invoice / Receipt</h2><table><tr><td>Order ID</td><td>${esc(o._id)}</td></tr><tr><td>Item</td><td>${esc(o.listing?.title)}</td></tr><tr><td>Seller</td><td>${esc(o.seller?.businessName || o.seller?.name)}</td></tr><tr><td>Amount</td><td>৳${esc(o.amount)}</td></tr><tr><td>Order Status</td><td>${esc(o.orderStatus)}</td></tr><tr><td>Payment Status</td><td>${esc(o.paymentStatus)}</td></tr><tr><td>Shipping</td><td>${esc(o.shippingAddress)}</td></tr><tr><td>Date</td><td>${esc(o.createdAt)}</td></tr></table><p>Generated from your Bechedaw order data.</p><script>window.print()<\/script></body></html>`
    );
    w.document.close();
  }

  const steps = ['pending', 'confirmed', 'shipped', 'delivered'];
  const idx = (s: string) => steps.indexOf(s);

  return (
    <Shell
      title="My Purchases"
      description="Orders you have placed as a buyer on Bechedaw."
      links={sellerLinks}
      guard={(m) => m.role === 'seller' && m.sellerStatus === 'approved'}
    >
      {err && <ErrorBox msg={err} />}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="card h-32 animate-pulse bg-stone-100" />
          ))}
        </div>
      ) : !orders.length ? (
        <Empty msg="You have not purchased anything yet. Sellers can buy like any buyer." />
      ) : (
        <StaggerGroup className="space-y-4">
        {orders.map((o) => (
          <StaggerItem key={o._id}>
          <div className="card p-5 transition hover:border-brand-200">
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <p className="font-bold text-slate-900">{o.listing?.title || 'Order'}</p>
                <p className="text-xs text-stone-400">
                  Order <span className="font-mono">{o._id.slice(-8)}</span> • {fmtDate(o.createdAt)} • Seller:{' '}
                  {o.seller?.businessName || o.seller?.name}
                </p>
              </div>
              <p className="text-lg font-extrabold text-brand-700">{fmtBDT(o.amount)}</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge>{o.orderStatus}</Badge>
              <Badge>{o.paymentStatus}</Badge>
              {o.refundRequested && (
                <span className="badge bg-orange-100 text-orange-800">refund requested</span>
              )}
            </div>
            {o.orderStatus !== 'cancelled' && (
              <div className="mt-4 grid grid-cols-4 gap-1.5" aria-label="Order progress">
                {steps.map((s, i) => {
                  const done = i <= idx(o.orderStatus);
                  return (
                    <span
                      key={s}
                      className={`flex items-center justify-center gap-1 rounded-full py-1.5 text-[11px] font-semibold capitalize ${
                        done
                          ? 'bg-brand-700 text-white'
                          : 'bg-stone-100 text-stone-500'
                      }`}
                    >
                      {done && <Check size={11} className="hidden sm:inline" />}
                      <span className="truncate">{s}</span>
                    </span>
                  );
                })}
              </div>
            )}
            <p className="mt-3 flex items-center gap-1.5 text-sm text-stone-500">
              <MapPin size={14} className="shrink-0 text-stone-400" />
              <span>Ship to: {o.shippingAddress}</span>
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={`/dashboard/user/orders/${o._id}`} className="btn-outline btn-sm">
                View Details
              </Link>
              {o.orderStatus === 'shipped' && (
                <button
                  className="btn-primary btn-sm"
                  onClick={() => act(o._id, { orderStatus: 'delivered' })}
                >
                  <PackageCheck size={14} /> Mark Delivered
                </button>
              )}
              {o.paymentStatus === 'paid' && !o.refundRequested && (
                <button
                  className="btn-ghost btn-sm"
                  onClick={() => act(o._id, { refundRequested: true })}
                >
                  <RotateCcw size={14} /> Request Refund
                </button>
              )}
              <button className="btn-ghost btn-sm" onClick={() => invoice(o)}>
                <Download size={14} /> Invoice (PDF)
              </button>
            </div>
            {o.orderStatus === 'delivered' && (
              <div className="mt-4 border-t border-stone-100 pt-4">
                <p className="text-sm font-semibold text-slate-800">Review this order</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <select
                    aria-label="Star rating"
                    className="input !w-28"
                    value={reviews[o._id]?.rating || 5}
                    onChange={(e) =>
                      setReviews({
                        ...reviews,
                        [o._id]: {
                          ...(reviews[o._id] || { comment: '' }),
                          rating: Number(e.target.value),
                        },
                      })
                    }
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'star' : 'stars'}
                      </option>
                    ))}
                  </select>
                  <input
                    className="input min-w-[200px] flex-1"
                    placeholder="Your review…"
                    value={reviews[o._id]?.comment || ''}
                    onChange={(e) =>
                      setReviews({
                        ...reviews,
                        [o._id]: {
                          ...(reviews[o._id] || { rating: 5 }),
                          comment: e.target.value,
                        },
                      })
                    }
                  />
                  <button className="btn-primary btn-sm" onClick={() => review(o)}>
                    Submit Review
                  </button>
                </div>
              </div>
            )}
          </div>
          </StaggerItem>
        ))}
        </StaggerGroup>
      )}
    </Shell>
  );
}