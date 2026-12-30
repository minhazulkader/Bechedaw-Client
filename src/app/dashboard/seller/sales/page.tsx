'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, MapPin, Phone, Truck } from 'lucide-react';
import Shell, { sellerLinks } from '@/components/DashboardShell';
import { apiFetch, fmtBDT, fmtDate } from '@/lib/api';
import { Badge, Empty, ErrorBox } from '@/components/ui';
import { useToast } from '@/components/toast';
import { broadcastLocalSync, useRealtimeSync } from '@/lib/realtime';

type SaleOrder = {
  _id: string;
  amount: number;
  orderStatus: string;
  paymentStatus: string;
  createdAt: string;
  shippingAddress?: string;
  phone?: string;
  buyer?: { name?: string; email?: string };
  listing?: { title?: string };
};

export default function Sales() {
  const toast = useToast();
  const [items, setItems] = useState<SaleOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingIds, setPendingIds] = useState<Record<string, boolean>>({});
  const [err, setErr] = useState('');

  const hasLoadedRef = useRef(false);
  const reqIdRef = useRef(0);

  const load = useCallback(async (silent = false) => {
    const reqId = ++reqIdRef.current;
    if (!hasLoadedRef.current && !silent) setLoading(true);
    if (!silent) setErr('');
    try {
      const j = await apiFetch('/orders/sales');
      if (reqId !== reqIdRef.current) return;
      setItems(Array.isArray(j.data) ? j.data : []);
      hasLoadedRef.current = true;
      setErr('');
    } catch (e) {
      if (reqId !== reqIdRef.current) return;
      if (!silent || !hasLoadedRef.current) {
        setErr((e as Error).message || 'Could not load sales.');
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

  async function act(id: string, status: string) {
    if (pendingIds[id]) return;
    setPendingIds((prev) => ({ ...prev, [id]: true }));
    try {
      const res = await apiFetch(`/orders/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ orderStatus: status }),
      });
      reqIdRef.current += 1;
      setItems((prev) =>
        prev.map((o) => (o._id === id ? { ...o, orderStatus: res.data?.orderStatus || status } : o))
      );
      broadcastLocalSync('order:updated', { entityId: id, orderStatus: status });
      toast(`Order ${status}`);
    } catch (e) {
      toast((e as Error).message, false);
    } finally {
      setPendingIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  }

  return (
    <Shell
      title="Sales"
      description="Confirm, ship, and complete verified paid orders from buyers."
      links={sellerLinks}
      guard={(m) => m.role === 'seller' && m.sellerStatus === 'approved'}
    >
      {err && <ErrorBox msg={err} />}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card h-28 animate-pulse bg-stone-100" />
          ))}
        </div>
      ) : items.length ? (
        <div className="space-y-3">
          {items.map((o) => {
            const isPaid = o.paymentStatus === 'paid';
            const rowBusy = Boolean(pendingIds[o._id]);
            return (
              <div key={o._id} className="card p-5 transition-colors hover:border-brand-200">
                <div className="flex flex-wrap justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-900">{o.listing?.title || 'Order'}</p>
                    <p className="mt-0.5 text-xs text-stone-400">
                      Buyer: {o.buyer?.name || 'Customer'} ({o.buyer?.email || '—'}) •{' '}
                      {fmtDate(o.createdAt)}
                    </p>
                    <p className="mt-1.5 flex items-center gap-1.5 text-sm text-stone-600">
                      <MapPin size={14} className="shrink-0 text-stone-400" />
                      <span>Ship to: {o.shippingAddress || '—'}</span>
                    </p>
                    {o.phone && (
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-stone-500">
                        <Phone size={13} className="shrink-0 text-stone-400" />
                        <span>Buyer phone: {o.phone}</span>
                      </p>
                    )}
                  </div>
                  <div className="sm:text-right">
                    <p className="text-lg font-extrabold text-brand-700">{fmtBDT(o.amount)}</p>
                    <div className="mt-1 flex flex-wrap gap-1.5 sm:justify-end">
                      <Badge>{o.paymentStatus}</Badge>
                      <Badge>{o.orderStatus}</Badge>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {!isPaid ? (
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">
                      <AlertCircle size={13} className="shrink-0" />
                      Awaiting verified buyer payment before shipping
                    </span>
                  ) : (
                    <>
                      {['pending', 'confirmed'].includes(o.orderStatus) && (
                        <button
                          disabled={rowBusy}
                          className="btn-primary btn-sm disabled:opacity-50"
                          onClick={() => void act(o._id, 'shipped')}
                        >
                          <Truck size={14} /> Mark Shipped
                        </button>
                      )}
                      {o.orderStatus === 'pending' && (
                        <button
                          disabled={rowBusy}
                          className="btn-outline btn-sm disabled:opacity-50"
                          onClick={() => void act(o._id, 'confirmed')}
                        >
                          <CheckCircle2 size={14} /> Confirm Order
                        </button>
                      )}
                      {o.orderStatus === 'shipped' && (
                        <button
                          disabled={rowBusy}
                          className="btn-ghost btn-sm disabled:opacity-50"
                          onClick={() => void act(o._id, 'delivered')}
                        >
                          Mark Delivered
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Empty msg="No sales yet." />
      )}
    </Shell>
  );
}