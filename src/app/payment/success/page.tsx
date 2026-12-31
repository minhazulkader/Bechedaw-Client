'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Shell, { userLinks } from '@/components/DashboardShell';
import PaymentVerificationCard from '@/components/PaymentVerificationCard';

function Inner() {
  const sp = useSearchParams();
  const sessionId = sp.get('session_id');
  const paymentFlag = sp.get('payment');

  return (
    <Shell
      title="Payment Confirmation"
      description="Server-side Stripe Checkout verification and order receipt."
      links={userLinks}
      guard={() => true}
    >
      <PaymentVerificationCard
        sessionId={sessionId}
        paymentFlag={paymentFlag}
        standalone={true}
      />
    </Shell>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <div className="card h-48 animate-pulse bg-stone-100" />
        </div>
      }
    >
      <Inner />
    </Suspense>
  );
}
