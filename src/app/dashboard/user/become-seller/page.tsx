'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Clock } from 'lucide-react';
import Shell, { useMe, userLinks } from '@/components/DashboardShell';
import { apiFetch, fmtDate } from '@/lib/api';
import { useToast } from '@/components/toast';
import { Badge, ErrorBox } from '@/components/ui';
import { useRealtimeSync } from '@/lib/realtime';

type SellerApp = {
  status: string;
  businessName: string;
  adminNote?: string;
  createdAt: string;
};

export default function BecomeSellerDash() {
  const { me } = useMe();
  const router = useRouter();
  const toast = useToast();
  const [app, setApp] = useState<SellerApp | null>(null);
  const [err, setErr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [f, setF] = useState({
    businessName: '',
    phone: '',
    address: '',
    businessDescription: '',
    nidOrDocument: '',
  });

  const load = useCallback(async () => {
    try {
      const j = await apiFetch('/seller-applications/mine');
      setApp(j.data);
    } catch (e) {
      setErr((e as Error).message || '');
    }
  }, []);

  useEffect(() => {
    if (me?.role === 'seller' && me?.sellerStatus === 'approved') {
      router.replace('/dashboard/seller');
    }
  }, [me, router]);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeSync(['sellerApplication:updated', 'user:updated'], () => {
    void load();
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch('/seller-applications', { method: 'POST', body: JSON.stringify(f) });
      toast('Application submitted');
      void load();
    } catch (error) {
      toast((error as Error).message, false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Shell
      title="Become a Seller"
      description="Apply for a verified seller account to publish listings on Bechedaw."
      links={userLinks}
      guard={() => true}
    >
      {err && (
        <div className="mb-4">
          <ErrorBox msg={err} />
        </div>
      )}

      {app && (
        <div className="card mb-6 max-w-xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-bold text-slate-900">Latest application: {app.businessName}</p>
            <Badge>{app.status}</Badge>
          </div>
          <p className="mt-1 text-xs text-stone-400">Submitted {fmtDate(app.createdAt)}</p>
          {app.adminNote && (
            <p className="mt-3 rounded-xl bg-stone-50 p-3 text-sm text-slate-700">
              <b>Admin note:</b> {app.adminNote}
            </p>
          )}
          {app.status === 'pending' && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              <Clock size={16} className="mt-0.5 shrink-0" />
              <span>Pending admin review. You cannot publish listings until approved.</span>
            </div>
          )}
          {app.status === 'approved' && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50 p-3 text-sm text-brand-800">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0" />
                Approved! Head to your Seller Dashboard to start listing.
              </span>
              <Link href="/dashboard/seller" className="btn-primary btn-sm">
                Open Seller Hub
              </Link>
            </div>
          )}
        </div>
      )}

      {(!app || app.status === 'rejected') && (
        <form onSubmit={submit} className="card max-w-xl space-y-4 p-5 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900">Apply to sell</h2>
          {(['businessName', 'phone', 'address'] as const).map((k) => (
            <div key={k}>
              <label className="label capitalize">
                {k === 'businessName' ? 'Business name' : k}
              </label>
              <input
                required
                className="input min-h-[44px]"
                value={f[k]}
                onChange={(e) => setF({ ...f, [k]: e.target.value })}
              />
            </div>
          ))}
          <div>
            <label className="label">NID / document (number or link)</label>
            <input
              className="input min-h-[44px]"
              value={f.nidOrDocument}
              onChange={(e) => setF({ ...f, nidOrDocument: e.target.value })}
              placeholder="NID number or document URL"
            />
          </div>
          <div>
            <label className="label">Business description</label>
            <textarea
              rows={4}
              className="input"
              value={f.businessDescription}
              onChange={(e) => setF({ ...f, businessDescription: e.target.value })}
              placeholder="Tell admins what items you plan to sell."
            />
          </div>
          <button disabled={submitting} className="btn-primary min-h-[44px] w-full sm:w-auto">
            {submitting ? 'Submitting…' : 'Submit Application'}
          </button>
        </form>
      )}
    </Shell>
  );
}
