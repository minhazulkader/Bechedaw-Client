'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Check, Download, PackageCheck, RotateCcw } from 'lucide-react';
import Shell, { userLinks } from '@/components/DashboardShell';
import { apiFetch, fmtBDT, fmtDate } from '@/lib/api';
import { useToast } from '@/components/toast';
import { Badge, ErrorBox } from '@/components/ui';
import { useRealtimeSync } from '@/lib/realtime';

const STEPS = ['pending', 'confirmed', 'shipped', 'delivered'];

export default function OrderDetail() {
  const { id } = useParams() as { id: string };
  const toast = useToast();
  const [o, setO] = useState<any>(null);
  const [err, setErr] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const load = useCallback(async () => {
    try {
      const j = await apiFetch(`/orders/${id}`);
      setO(j.data);
      setErr('');
    } catch (e) {
      setErr((e as Error).message || 'Could not load order.');
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeSync(['order:updated', 'payment:updated'], (ev) => {
    if (!ev.entityId || ev.entityId === id || ev.type === 'payment:updated') {
      void load();
    }
  });

  async function act(body: object) {
    try {
      await apiFetch(`/orders/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
      toast('Order updated');
      void load();
    } catch (e) {
      toast((e as Error).message, false);
    }
  }

  async function review() {
    if (!comment.trim()) {
      toast('Write a review first', false);
      return;
    }
    try {
      await apiFetch('/reviews', {
        method: 'POST',
        body: JSON.stringify({ orderId: id, rating, comment }),
      });
      toast('Review submitted');
    } catch (e) {
      toast((e as Error).message, false);
    }
  }

  function downloadReceipt() {
    if (!o) return;
    const esc = (v: unknown) =>
      String(v ?? '').replace(/[<>&"']/g, (c) =>
        ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c] || c)
      );
    const w = window.open('', '_blank', 'noopener,noreferrer');
    if (!w) return;
    w.document.write(
      `<!doctype html><html><head><title>Bechedaw Receipt</title><style>body{font-family:Arial,sans-serif;padding:40px;color:#111}table{width:100%;border-collapse:collapse;margin-top:16px}td,th{border:1px solid #ddd;padding:10px;text-align:left}</style></head><body><h1>Bechedaw.com</h1><h2>Payment Receipt / Invoice</h2><table><tr><td>Order ID</td><td>${esc(o._id)}</td></tr><tr><td>Item</td><td>${esc(o.listing?.title)}</td></tr><tr><td>Seller</td><td>${esc(o.seller?.businessName || o.seller?.name)}</td></tr><tr><td>Amount</td><td>৳${esc(o.amount)}</td></tr><tr><td>Order Status</td><td>${esc(o.orderStatus)}</td></tr><tr><td>Payment Status</td><td>${esc(o.paymentStatus)}</td></tr><tr><td>Shipping</td><td>${esc(o.shippingAddress)}</td></tr><tr><td>Date</td><td>${esc(o.createdAt)}</td></tr></table><p>Generated from your Bechedaw order data.</p><script>window.print()<\/script></body></html>`
    );
    w.document.close();
  }

  const idx = o ? STEPS.indexOf(o.orderStatus) : -1;

  return (
    <Shell
      title="Order Details"
      description="Complete summary, delivery status, and seller details."
      actions={
        <Link href="/dashboard/user/orders" className="btn-ghost btn-sm">
          <ArrowLeft size={14} /> Back to Orders
        </Link>
      }
      links={userLinks}
      guard={() => true}
    >
      {err && <ErrorBox msg={err} />}
      {o ? (
        <div className="card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-xl font-bold text-slate-900">{o.listing?.title || 'Order'}</h2>
              <p className="mt-0.5 font-mono text-xs text-stone-400">
                Order {String(o._id).slice(-8)} • {fmtDate(o.createdAt)}
              </p>
            </div>
            <p className="text-2xl font-extrabold text-brand-700">{fmtBDT(o.amount)}</p>
          </div>

          {o.listing?.images?.[0] && (
            <div className="mt-4 overflow-hidden rounded-2xl border border-stone-200 bg-white">
              <img
                src={o.listing.images[0]}
                alt={o.listing.title || 'Order item'}
                className="h-56 w-full object-contain p-2 sm:h-64"
              />
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <Badge>{o.orderStatus}</Badge>
            <Badge>{o.paymentStatus}</Badge>
            {o.refundRequested && (
              <span className="badge bg-orange-100 text-orange-800">refund requested</span>
            )}
          </div>

          {o.orderStatus !== 'cancelled' && (
            <div className="mt-4 grid grid-cols-4 gap-1.5" aria-label="Order progress">
              {STEPS.map((s, i) => {
                const done = i <= idx;
                return (
                  <div
                    key={s}
                    className={`flex items-center justify-center gap-1 rounded-full py-1.5 text-[11px] font-semibold capitalize ${
                      done ? 'bg-brand-700 text-white' : 'bg-stone-100 text-stone-500'
                    }`}
                  >
                    {done && <Check size={11} className="hidden sm:inline" />}
                    <span className="truncate">{s}</span>
                  </div>
                );
              })}
            </div>
          )}

          <dl className="mt-5 grid gap-4 rounded-xl bg-stone-50 p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-stone-400">Seller</dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {o.seller?.businessName || o.seller?.name}
                {o.seller?.email ? ` (${o.seller.email})` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-stone-400">
                Shipping address
              </dt>
              <dd className="mt-0.5 font-medium text-slate-900">{o.shippingAddress || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-stone-400">Phone</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{o.phone || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-stone-400">Placed</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{fmtDate(o.createdAt)}</dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap gap-2">
            {o.orderStatus === 'shipped' && (
              <button
                className="btn-primary btn-sm"
                onClick={() => void act({ orderStatus: 'delivered' })}
              >
                <PackageCheck size={14} /> Mark as Delivered
              </button>
            )}
            {!o.refundRequested && o.paymentStatus === 'paid' && (
              <button
                className="btn-ghost btn-sm"
                onClick={() => void act({ refundRequested: true })}
              >
                <RotateCcw size={14} /> Request Refund
              </button>
            )}
            {o.paymentStatus === 'paid' && (
              <button type="button" className="btn-outline btn-sm" onClick={downloadReceipt}>
                <Download size={14} /> Download Receipt
              </button>
            )}
          </div>

          {o.orderStatus === 'delivered' && (
            <div className="mt-6 border-t border-stone-100 pt-5">
              <p className="text-sm font-semibold text-slate-900">Leave a Review</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <select
                  aria-label="Star rating"
                  className="input !w-28"
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'star' : 'stars'}
                    </option>
                  ))}
                </select>
                <input
                  className="input min-w-[200px] flex-1"
                  placeholder="Share your experience…"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
                <button className="btn-primary btn-sm" onClick={() => void review()}>
                  Submit Review
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        !err && (
          <div className="card space-y-4 p-6">
            <div className="h-7 w-2/3 animate-pulse rounded bg-stone-200" />
            <div className="h-56 animate-pulse rounded-2xl bg-stone-100" />
            <div className="h-24 animate-pulse rounded-xl bg-stone-100" />
          </div>
        )
      )}
    </Shell>
  );
}
