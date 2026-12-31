'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  LayoutDashboard,
  Loader2,
  RefreshCw,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import { apiFetch, fmtBDT } from '@/lib/api';
import { Badge } from '@/components/ui';
import { EASE_OUT } from '@/components/motion';
import { broadcastLocalSync } from '@/lib/realtime';

export type VerifiedPaymentSummary = {
  orderId: string;
  orderStatus: string;
  paymentStatus: string;
  amount: number;
  currency: string;
  transactionId?: string;
  listingTitle?: string;
};

type VerifyState =
  | { phase: 'idle' }
  | { phase: 'verifying' }
  | { phase: 'success'; summary: VerifiedPaymentSummary; alreadyVerified: boolean }
  | { phase: 'cancelled' }
  | { phase: 'error'; message: string };

export default function PaymentVerificationCard({
  sessionId,
  paymentFlag,
  onVerified,
  standalone = false,
}: {
  sessionId?: string | null;
  paymentFlag?: string | null;
  onVerified?: (summary: VerifiedPaymentSummary) => void;
  standalone?: boolean;
}) {
  const sid = String(sessionId || '').trim();
  const flag = String(paymentFlag || '').trim().toLowerCase();

  const [state, setState] = useState<VerifyState>(() => {
    if (flag === 'cancelled') return { phase: 'cancelled' };
    if (sid) return { phase: 'verifying' };
    if (standalone) {
      return {
        phase: 'error',
        message: 'No payment session ID was provided. Please open your orders to check payment status.',
      };
    }
    return { phase: 'idle' };
  });

  const inFlightRef = useRef<string | null>(null);
  const verifiedSidRef = useRef<string | null>(null);
  const onVerifiedRef = useRef(onVerified);
  onVerifiedRef.current = onVerified;

  const verifySession = useCallback(async (targetSid: string, forceRetry = false) => {
    if (!targetSid) return;
    if (!forceRetry && (inFlightRef.current === targetSid || verifiedSidRef.current === targetSid)) {
      return;
    }
    inFlightRef.current = targetSid;
    setState({ phase: 'verifying' });
    try {
      const res = await apiFetch('/payments/checkout-verify', {
        method: 'POST',
        body: JSON.stringify({ sessionId: targetSid }),
      });

      const payment = res?.data as
        | {
            order?: string | { _id?: string };
            amount?: number;
            currency?: string;
            status?: string;
            transactionId?: string;
          }
        | undefined;

      const s = res?.summary as Partial<VerifiedPaymentSummary> | undefined;
      const paymentStatus = String(s?.paymentStatus || payment?.status || '').toLowerCase();

      if (paymentStatus !== 'paid') {
        setState({
          phase: 'error',
          message: `Payment status is "${paymentStatus || 'pending'}" — not yet verified as paid.`,
        });
        return;
      }

      const resolvedOrderId =
        s?.orderId ||
        (typeof payment?.order === 'string' ? payment.order : payment?.order?._id) ||
        '';

      const summary: VerifiedPaymentSummary = {
        orderId: String(resolvedOrderId),
        orderStatus: String(s?.orderStatus || 'confirmed'),
        paymentStatus: 'paid',
        amount: Number(s?.amount ?? payment?.amount ?? 0),
        currency: String(s?.currency || payment?.currency || 'bdt').toUpperCase(),
        transactionId: s?.transactionId || payment?.transactionId || '',
        listingTitle: s?.listingTitle || '',
      };

      verifiedSidRef.current = targetSid;
      setState({
        phase: 'success',
        summary,
        alreadyVerified: res?.message === 'Already verified',
      });
      broadcastLocalSync('order:updated', {
        entityId: summary.orderId || undefined,
        paymentStatus: 'paid',
        orderStatus: summary.orderStatus,
        action: 'paid',
      });
      onVerifiedRef.current?.(summary);
    } catch (e) {
      setState({
        phase: 'error',
        message: (e as Error).message || 'Could not verify payment session.',
      });
    } finally {
      if (inFlightRef.current === targetSid) {
        inFlightRef.current = null;
      }
    }
  }, []);

  useEffect(() => {
    if (flag === 'cancelled') {
      setState({ phase: 'cancelled' });
      return;
    }
    if (sid) {
      void verifySession(sid);
    } else if (standalone) {
      setState({
        phase: 'error',
        message: 'No checkout session was found in the URL. Check your orders for payment status.',
      });
    } else {
      setState({ phase: 'idle' });
    }
  }, [sid, flag, standalone, verifySession]);

  if (state.phase === 'idle') return null;

  if (state.phase === 'verifying') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="card mb-6 flex flex-col items-center gap-3 border-brand-200 bg-brand-50/50 p-6 text-center sm:flex-row sm:text-left"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
          <Loader2 size={22} className="animate-spin" />
        </span>
        <div>
          <p className="font-bold text-slate-900">Verifying your payment with Stripe…</p>
          <p className="mt-0.5 text-sm text-stone-600">
            Confirming your payment status, BDT amount, and order record with the server.
          </p>
        </div>
      </div>
    );
  }

  if (state.phase === 'cancelled') {
    return (
      <div
        role="status"
        className="card mb-6 border-amber-200 bg-amber-50/70 p-5 sm:p-6"
      >
        <div className="flex items-start gap-3">
          <XCircle size={22} className="mt-0.5 shrink-0 text-amber-700" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold text-amber-950">Checkout Cancelled</h2>
            <p className="mt-1 text-sm text-amber-900">
              No payment was completed and your session remains signed in. You can return to
              listings to try again whenever you are ready.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <Link href="/listings" className="btn-primary btn-sm">
                <ShoppingBag size={14} /> Browse Listings
              </Link>
              <Link href="/dashboard/user" className="btn-outline btn-sm">
                <LayoutDashboard size={14} /> Go to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (state.phase === 'error') {
    return (
      <div
        role="alert"
        className="card mb-6 border-amber-300 bg-amber-50/80 p-5 sm:p-6"
      >
        <div className="flex items-start gap-3">
          <AlertCircle size={22} className="mt-0.5 shrink-0 text-amber-700" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold text-amber-950">Payment Not Verified</h2>
            <p className="mt-1 text-sm text-amber-900">{state.message}</p>
            <p className="mt-1 text-xs text-amber-800/90">
              Orders are only confirmed after server-side Stripe verification succeeds. You can
              safely retry without creating duplicate charges or orders.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {sid && (
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  onClick={() => void verifySession(sid, true)}
                >
                  <RefreshCw size={14} /> Retry Verification
                </button>
              )}
              <Link href="/dashboard/user/orders" className="btn-outline btn-sm">
                View My Orders
              </Link>
              <Link href="/dashboard/user" className="btn-ghost btn-sm">
                Go to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const { summary } = state;

  return (
    <motion.section
      aria-label="Verified payment confirmation"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE_OUT }}
      className="card mb-6 overflow-hidden border-brand-200 bg-white shadow-sm"
    >
      <div className="flex items-start gap-3.5 border-b border-brand-100 bg-brand-50/70 px-5 py-4 sm:px-6">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-700 text-white shadow-sm">
          <CheckCircle2 size={22} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
            Payment Verified
          </p>
          <h2 className="mt-0.5 text-lg font-extrabold text-slate-900 sm:text-xl">
            Thank you! Your order is confirmed.
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Your Stripe Checkout payment has been verified server-side and recorded against your
            order.
          </p>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        <dl className="grid gap-3 rounded-xl bg-stone-50 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="min-w-0">
            <dt className="text-xs font-semibold uppercase tracking-wide text-stone-400">
              Order Reference
            </dt>
            <dd className="mt-1 truncate font-mono font-bold text-slate-900" title={summary.orderId}>
              {summary.orderId ? `#${summary.orderId.slice(-8).toUpperCase()}` : 'Confirmed'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-stone-400">
              Amount Verified
            </dt>
            <dd className="mt-1 font-extrabold text-brand-700">
              {fmtBDT(summary.amount)}{' '}
              <span className="text-xs font-semibold text-stone-500">({summary.currency})</span>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-stone-400">
              Payment Status
            </dt>
            <dd className="mt-1 flex flex-wrap gap-1.5">
              <Badge>{summary.paymentStatus}</Badge>
              <Badge>{summary.orderStatus}</Badge>
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs font-semibold uppercase tracking-wide text-stone-400">
              {summary.listingTitle ? 'Item' : 'Transaction Ref'}
            </dt>
            <dd className="mt-1 truncate font-medium text-slate-800">
              {summary.listingTitle || summary.transactionId || 'Verified via Stripe'}
            </dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          {summary.orderId ? (
            <Link
              href={`/dashboard/user/orders/${summary.orderId}`}
              className="btn-primary btn-sm"
            >
              View Order <ArrowRight size={14} />
            </Link>
          ) : (
            <Link href="/dashboard/user/orders" className="btn-primary btn-sm">
              View Order <ArrowRight size={14} />
            </Link>
          )}
          <Link href="/dashboard/user" className="btn-outline btn-sm">
            <LayoutDashboard size={14} /> Go to Dashboard
          </Link>
          {standalone && (
            <Link href="/dashboard/user/orders" className="btn-ghost btn-sm">
              All My Orders
            </Link>
          )}
        </div>
      </div>
    </motion.section>
  );
}
