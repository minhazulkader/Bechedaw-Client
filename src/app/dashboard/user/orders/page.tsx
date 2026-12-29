'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Check, Download, MapPin, PackageCheck, RotateCcw } from 'lucide-react';
import Shell, { userLinks } from '@/components/DashboardShell';
import { apiFetch, fmtBDT, fmtDate } from '@/lib/api';
import { useToast } from '@/components/toast';
import { Badge, Empty, ErrorBox } from '@/components/ui';
import { StaggerGroup, StaggerItem } from '@/components/motion';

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

const STEPS = ['pending', 'confirmed', 'shipped', 'delivered'];

function OrderTimeline({ status }: { status: string }) {
  const idx = STEPS.indexOf(status);
  if (status === 'cancelled') {
    return (
      <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
        Order cancelled
      </p>
    );
  }
  return (
    <div className="mt-4 grid grid-cols-4 gap-1.5" aria-label="Order progress">
      {STEPS.map((s, i) => {
        const done = i <= idx;
        return (
          <div
            key={s}
            className={`flex items-center justify-center gap-1 rounded-full py-1.5 text-[11px] font-semibold capitalize transition-colors ${
              done ? 'bg-brand-700 text-white' : 'bg-stone-100 text-stone-500'
            }`}
          >
            {done && <Check size={11} className="hidden sm:inline" />}
            <span className="truncate">{s}</span>
          </div>
        );
      })}
    </div>
  );
}

function Inner() {
  const toast = useToast();
  const sp = useSearchParams();
  const [orders, setOrders] = useState<O[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [reviews, setReviews] = useState<Record<string, { rating: number; comment: string }>>({});
  const verifiedRef = typeof window !== 'undefined' ? sessionStorage.getItem('verified') : '';
  const [verifyErr, setVerifyErr] = useState('');
  const [sidState] = useState(() =>
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('session_id') || '' : ''
  );

  async function load() {
    setLoading(true);
    setErr('');
    try {
      const j = await apiFetch('/orders/mine');
      setOrders(Array.isArray(j.data) ? j.data : []);
    } catch (e) {
      setErr((e as Error).message || 'Could not load orders.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function doVerify(sid: string) {
    try {
      await apiFetch('/payments/checkout-verify', {
        method: 'POST',
        body: JSON.stringify({ sessionId: sid }),
      });
      sessionStorage.setItem('verified', sid);
      setVerifyErr('');
      toast('Payment verified! Order confirmed.');
      void load();
    } catch (e) {
      sessionStorage.removeItem('verified');
      setVerifyErr((e as Error).message);
      toast((e as Error).message, false);
    }
  }

  useEffect(() => {
    const sid = sp.get('session_id');
    if (sid && !verifiedRef) void doVerify(sid);
  }, [sp]);

  async function act(id: string, body: object) {
    try {
      await apiFetch(`/orders/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
      toast('Order updated');
      void load();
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

  return (
    <Shell
      title="My Orders"
      description="View order progress, download invoices, confirm deliveries, and leave reviews."
      links={userLinks}
      guard={() => true}
    >
      {verifyErr && (
        <div className="card mb-5 flex flex-wrap items-center justify-between gap-3 border-amber-300 bg-amber-50/70 p-4">
          <p className="text-sm text-amber-900">
            Payment verification could not complete: {verifyErr}. Your payment is not marked paid
            yet — you can safely retry (verification is idempotent).
          </p>
          <button
            className="btn-primary btn-sm"
            onClick={() => sidState && void doVerify(sidState)}
          >
            Retry verification
          </button>
        </div>
      )}

      {err && (
        <div className="mb-4">
          <ErrorBox msg={err} />
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card h-36 animate-pulse bg-stone-100" />
          ))}
        </div>
      ) : !orders.length ? (
        <Empty msg="No orders yet. Browse listings to place your first order." />
      ) : (
        <StaggerGroup className="space-y-4">
          {orders.map((o) => (
            <StaggerItem key={o._id}>
              <div className="card p-5 transition hover:border-brand-200">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    {o.listing?.images?.[0] && (
                      <img
                        src={o.listing.images[0]}
                        alt={o.listing.title || 'Order item'}
                        className="h-14 w-16 shrink-0 rounded-xl bg-stone-100 object-cover"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900">{o.listing?.title || 'Order'}</p>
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

                <OrderTimeline status={o.orderStatus} />

                <p className="mt-3 flex items-center gap-1.5 text-sm text-stone-500">
                  <MapPin size={14} className="shrink-0 text-stone-400" />
                  <span className="truncate">Ship to: {o.shippingAddress || '—'}</span>
                </p>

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
              </div>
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
