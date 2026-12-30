'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Shell, { adminLinks } from '@/components/DashboardShell';
import { apiFetch, fmtBDT } from '@/lib/api';
import { Badge, Empty, ErrorBox } from '@/components/ui';
import { useRealtimeSync } from '@/lib/realtime';

type TxItem = {
  _id: string;
  transactionId?: string;
  stripeSessionId?: string;
  order?: { _id?: string };
  buyer?: { name?: string };
  seller?: { name?: string; businessName?: string };
  amount: number;
  method: string;
  status: string;
};

export default function Tx() {
  const [items, setItems] = useState<TxItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const hasLoadedRef = useRef(false);
  const reqIdRef = useRef(0);

  const load = useCallback(async (silent = false) => {
    const reqId = ++reqIdRef.current;
    if (!hasLoadedRef.current && !silent) setLoading(true);
    try {
      const j = await apiFetch('/payments/admin/all');
      if (reqId !== reqIdRef.current) return;
      setItems(Array.isArray(j.data) ? j.data : []);
      hasLoadedRef.current = true;
      setErr('');
    } catch (e) {
      if (reqId !== reqIdRef.current) return;
      if (!silent || !hasLoadedRef.current) {
        setErr((e as Error).message || 'Could not load transactions.');
      }
    } finally {
      if (reqId === reqIdRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeSync(['payment:updated', 'order:updated'], () => {
    void load(true);
  });

  const rev = items.filter((p) => p.status === 'paid').reduce((a, p) => a + p.amount, 0);

  return (
    <Shell
      title="Transactions"
      description="Verified Stripe payment records across the marketplace."
      links={adminLinks}
      guard={(m) => m.role === 'admin'}
    >
      <div className="card mb-5 inline-flex items-baseline gap-2.5 border-brand-200 bg-brand-50/60 px-5 py-3.5">
        <span className="text-sm font-medium text-brand-900">Platform revenue (paid):</span>
        <span className="text-lg font-extrabold text-brand-800">{fmtBDT(rev)}</span>
      </div>

      {err && (
        <div className="mb-4">
          <ErrorBox msg={err} />
        </div>
      )}

      {loading ? (
        <div className="card h-52 animate-pulse bg-stone-100" />
      ) : items.length ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[680px] text-sm">
            <thead className="border-b border-stone-200 bg-stone-50">
              <tr className="text-left">
                <th className="th">Txn ID</th>
                <th className="th">Order</th>
                <th className="th">Buyer</th>
                <th className="th">Seller</th>
                <th className="th">Amount</th>
                <th className="th">Method</th>
                <th className="th">Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr
                  key={p._id}
                  className="border-b border-stone-100 transition-colors last:border-0 hover:bg-stone-50/70"
                >
                  <td className="td max-w-[180px] truncate font-mono text-xs text-slate-600">
                    {p.transactionId || p.stripeSessionId || p._id}
                  </td>
                  <td className="td font-mono text-xs text-stone-500">
                    {String(p.order?._id || '').slice(-8)}
                  </td>
                  <td className="td text-slate-800">{p.buyer?.name || '—'}</td>
                  <td className="td text-slate-800">
                    {p.seller?.businessName || p.seller?.name || '—'}
                  </td>
                  <td className="td font-bold text-brand-700">{fmtBDT(p.amount)}</td>
                  <td className="td capitalize text-stone-600">{p.method}</td>
                  <td className="td">
                    <Badge>{p.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty msg="No transactions yet." />
      )}
    </Shell>
  );
}
