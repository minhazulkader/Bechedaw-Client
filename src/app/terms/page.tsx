import Link from 'next/link';

export default function Terms() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">Terms &amp; Privacy</h1>
      <div className="mt-6 space-y-5 text-sm leading-relaxed text-stone-600">
        <section>
          <h2 className="text-lg font-bold text-stone-900">1. Marketplace rules</h2>
          <p>
            Sellers must be admin-approved before listing. Listings are reviewed before becoming
            public. Prohibited or misrepresented items may be removed and accounts sanctioned.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-stone-900">2. Payments</h2>
          <p>
            Payments are processed securely via Stripe Checkout. An order is confirmed only after
            backend verification of the Stripe session. Never pay outside Bechedaw — off-platform
            payments are not protected.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-stone-900">3. Orders &amp; reviews</h2>
          <p>
            Sellers ship confirmed orders and update tracking status. Buyers mark orders delivered
            after receipt and may leave one review per delivered order.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-stone-900">4. Privacy</h2>
          <p>
            We use your account details to operate the marketplace (orders, notifications, seller
            review). We never publish passwords or payment secrets, and API keys are kept
            server-side only.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-stone-900">5. Contact</h2>
          <p>
            For marketplace questions, visit our{' '}
            <Link href="/contact" className="font-semibold text-emerald-700 hover:underline">
              Contact page
            </Link>
            . Service region: Dhaka, Bangladesh.
          </p>
        </section>
      </div>
    </div>
  );
}
