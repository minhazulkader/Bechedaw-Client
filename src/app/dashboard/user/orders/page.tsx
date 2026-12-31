'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Download, MapPin, PackageCheck, Phone, RotateCcw } from 'lucide-react';
import Shell, { userLinks } from '@/components/DashboardShell';
import OrderTrackingTimeline from '@/components/OrderTrackingTimeline';
import PaymentVerificationCard from '@/components/PaymentVerificationCard';
import { apiFetch, fmtBDT, fmtDate } from '@/lib/api';
import { openOrderInvoice } from '@/lib/invoice';
import { useToast } from '@/components/toast';
import { Badge, Empty, ErrorBox } from '@/components/ui';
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
  phone?: string;
  listing?: { title?: string; price?: number; images?: string[] };
  buyer?: { name?: string; email?: string };
  seller?: { name?: string; businessName?: string; email?: string };
};

function Inner() {
  const toast = useToast();
  const sp = useSearchParams();
  const sessionId = sp.get('session_id');
  const paymentFlag = sp.get('payment');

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
        setErr((e as Error).message || 'Could not load orders.');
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

  const handlePaymentVerified = useCallback(() => {
    toast('Payment verified! Order confirmed.');
    void load(true);
  }, [load, toast]);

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
    const ok = openOrderInvoice(o);
    if (!ok) toast('Please allow pop-ups to open and print your invoice.', false);
  }

  return (
    <Shell
      title="My Orders"
      description="Track live order progress, download invoices, confirm deliveries, and leave reviews."
      links={userLinks}
      guard={() => true}
    >
      <PaymentVerificationCard
        sessionId={sessionId}
        paymentFlag={paymentFlag}
        onVerified={handlePaymentVerified}
      />

      {err && (
        <div className="mb-4">
          <ErrorBox msg={err} />
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card h-44 animate-pulse bg-stone-100" />
          ))}
        </div>
      ) : !orders.length ? (
        <Empty msg="No orders yet. Browse listings to place your first order." />
      ) : (
        <StaggerGroup className="space-y-4">
          {orders.map((o) => (
            <StaggerItem key={o._id}>
              <article className="card p-5 transition-all duration-200 hover:border-brand-200 hover:shadow-md">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3.5">
                    {o.listing?.images?.[0] && (
                      <img
                        src={o.listing.images[0]}
                        alt={o.listing.title || 'Order item'}
                        className="h-16 w-20 shrink-0 rounded-xl border border-stone-200 bg-white object-contain p-1"
                      />
                    )}
                    <div className="min-w-0">
                      <h2 className="font-bold text-slate-900">{o.listing?.title || 'Order'}</h2>
                      <p className="mt-0.5 text-xs text-stone-400">
                        Order <span className="font-mono">{o._id.slice(-8)}</span> •{' '}
                        {fmtDate(o.createdAt)} • Seller:{' '}
                        {o.seller?.businessName || o.seller?.name || 'Verified Seller'}
                      </p>
                    </div>
                  </div>
                  <p className="text-lg font-extrabold text-brand-700">{fmtBDT(o.amount)}</p>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge>{o.orderStatus}</Badge>
                  <Badge>{o.paymentStatus}</Badge>
                  {o.refundRequested && (
                    <span className="badge bg-orange-100 text-orange-800">refund requested</span>
                  )}
                </div>

                <OrderTrackingTimeline status={o.orderStatus} />

                <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-stone-500">
                  <p className="flex min-w-0 items-center gap-1.5">
                    <MapPin size={14} className="shrink-0 text-stone-400" />
                    <span className="truncate">Ship to: {o.shippingAddress || '—'}</span>
                  </p>
                  {o.phone && (
                    <p className="flex items-center gap-1.5 text-xs text-stone-500">
                      <Phone size={13} className="shrink-0 text-stone-400" />
                      <span>{o.phone}</span>
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Link href={`/dashboard/user/orders/${o._id}`} className="btn-outline btn-sm">
                    View Details
                  </Link>
                  {o.orderStatus === 'shipped' && (
                    <button
                      className="btn-primary btn-sm"
                      onClick={() => void act(o._id, { orderStatus: 'delivered' })}
                    >
                      <PackageCheck size={14} /> Mark Delivered
                    </button>
                  )}
                  {o.paymentStatus === 'paid' && !o.refundRequested && (
                    <button
                      className="btn-ghost btn-sm"
                      onClick={() => void act(o._id, { refundRequested: true })}
                    >
                      <RotateCcw size={14} /> Request Refund
                    </button>
                  )}
                  <button className="btn-ghost btn-sm" onClick={() => invoice(o)}>
                    <Download size={14} /> Invoice / Print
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
                        className="input min-w-[180px] flex-1"
                        placeholder="Share your experience with this item…"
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
                      <button className="btn-primary btn-sm" onClick={() => void review(o)}>
                        Submit Review
                      </button>
                    </div>
                  </div>
                )}
              </article>
            </StaggerItem>
          ))}
        </StaggerGroup>
      )}
    </Shell>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  );
}
