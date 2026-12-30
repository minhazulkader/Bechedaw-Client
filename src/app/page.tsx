'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  ShieldCheck,
  Wallet,
  Store,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  MessageSquareCheck,
  MapPin,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { ListingCard, SkeletonGrid, ErrorBox, Empty, type Listing } from '@/components/ui';
import { FadeIn, StaggerGroup, StaggerItem } from '@/components/motion';
import { useRealtimeSync } from '@/lib/realtime';

type Cat = { _id: string; name: string; icon?: string; description?: string };

export default function Home() {
  const [featured, setFeatured] = useState<Listing[]>([]);
  const [latest, setLatest] = useState<Listing[]>([]);
  const [cats, setCats] = useState<Cat[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const loadHome = useCallback(async (silent = false) => {
    try {
      const [f, l, c] = await Promise.all([
        apiFetch('/listings/featured', {}, false),
        apiFetch('/listings?sort=newest&limit=4', {}, false),
        apiFetch('/categories', {}, false),
      ]);
      setFeatured(Array.isArray(f.data) ? f.data : []);
      setLatest(Array.isArray(l.data) ? l.data : []);
      setCats(Array.isArray(c.data) ? c.data : []);
      setErr('');
    } catch (e) {
      if (!silent) setErr((e as Error).message || 'Could not load marketplace data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHome();
  }, [loadHome]);

  useRealtimeSync(['listing:public', 'category:updated'], () => {
    void loadHome(true);
  });

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-brand-950 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.22),transparent_48%),radial-gradient(circle_at_bottom_left,rgba(251,191,36,0.08),transparent_45%)]"
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 sm:py-16 md:py-20 lg:grid-cols-12 lg:gap-12 xl:py-24">
          <div className="lg:col-span-7">
            <FadeIn y={8} delay={0}>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-amber-300 ring-1 ring-white/15">
                <MapPin size={13} /> Trusted Community Marketplace across Bangladesh
              </span>
            </FadeIn>

            <FadeIn y={12} delay={0.06}>
              <h1 className="mt-4 text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-4xl md:text-5xl lg:text-[3.5rem]">
                Buy &amp; sell pre-loved goods,{' '}
                <span className="text-amber-400">safely in BDT.</span>
              </h1>
            </FadeIn>

            <FadeIn y={10} delay={0.12}>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-brand-100/90 sm:text-base md:text-lg">
                Discover verified phones, laptops, bikes, furniture, and everyday essentials from
                real sellers — with admin-moderated listings, transparent ৳ pricing, and
                server-verified checkout.
              </p>
            </FadeIn>

            <FadeIn y={10} delay={0.18}>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Link
                  href="/listings"
                  prefetch={true}
                  className="btn-primary min-h-[46px] w-full !bg-amber-400 !text-stone-950 hover:!bg-amber-300 sm:w-auto sm:!px-6"
                >
                  Browse Listings <ArrowRight size={16} />
                </Link>
                <Link
                  href="/become-a-seller"
                  prefetch={true}
                  className="btn-ghost min-h-[46px] w-full border border-white/25 !bg-white/10 !text-white hover:!bg-white/20 sm:w-auto sm:!px-6"
                >
                  Become a Seller
                </Link>
              </div>
            </FadeIn>
          </div>

          <FadeIn delay={0.16} y={14} className="lg:col-span-5">
            <div className="rounded-3xl border border-white/15 bg-white/[0.08] p-5 backdrop-blur-sm sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                Why Bechedaw.com
              </p>
              <h2 className="mt-1 text-lg font-bold sm:text-xl">Built for safer local trade</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                {[
                  [ShieldCheck, 'Admin-approved sellers', 'Every seller application is reviewed before listing.'],
                  [CheckCircle2, 'Moderated listings', 'Listings are checked before going public in the catalogue.'],
                  [Wallet, 'Protected BDT checkout', 'Prices are verified server-side against MongoDB records.'],
                  [Sparkles, 'AI Shopping Assistant', 'Ask in natural language and get real matching listings.'],
                ].map(([I, title, desc]) => {
                  const Icon = I as React.ElementType;
                  return (
                    <div key={title as string} className="flex items-start gap-3">
                      <span className="mt-0.5 shrink-0 rounded-xl bg-brand-500/20 p-2 text-amber-300">
                        <Icon size={18} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white">{title as string}</p>
                        <p className="text-xs text-brand-100/80">{desc as string}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Popular Categories */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Popular Categories
            </h2>
            <p className="mt-0.5 text-sm text-stone-500">
              Live categories from the Bechedaw catalogue.
            </p>
          </div>
          <Link
            href="/categories"
            prefetch={true}
            className="shrink-0 text-sm font-semibold text-brand-700 hover:underline"
          >
            All categories →
          </Link>
        </div>

        {err && (
          <div className="mb-5">
            <ErrorBox msg={err} />
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card h-28 animate-pulse bg-stone-100" />
            ))}
          </div>
        ) : cats.length ? (
          <StaggerGroup className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
            {cats.slice(0, 6).map((c) => (
              <StaggerItem key={c._id}>
                <Link
                  href={`/listings?category=${c._id}`}
                  prefetch={true}
                  className="card flex h-full flex-col items-center justify-center p-5 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md"
                >
                  <div className="text-3xl">{c.icon || '🏷️'}</div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{c.name}</p>
                </Link>
              </StaggerItem>
            ))}
          </StaggerGroup>
        ) : (
          !err && <Empty msg="No categories available yet." />
        )}
      </section>

      {/* Featured Listings */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-14">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Featured Listings
            </h2>
            <p className="mt-0.5 text-sm text-stone-500">
              Hand-picked approved items from verified sellers.
            </p>
          </div>
          <Link
            href="/listings"
            prefetch={true}
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
          >
            View all <ArrowRight size={15} />
          </Link>
        </div>

        {loading ? (
          <SkeletonGrid count={4} />
        ) : featured.length ? (
          <StaggerGroup className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {featured.map((l) => (
              <StaggerItem key={l._id}>
                <ListingCard l={l} />
              </StaggerItem>
            ))}
          </StaggerGroup>
        ) : (
          <div className="card p-8 text-center">
            <p className="font-semibold text-slate-800">No featured listings right now</p>
            <p className="mt-1 text-sm text-stone-500">
              Explore all approved items in the marketplace or list your first item.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <Link href="/listings" prefetch={true} className="btn-primary btn-sm">
                Browse Listings
              </Link>
              <Link href="/become-a-seller" prefetch={true} className="btn-outline btn-sm">
                Become a Seller
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Latest Arrivals (real approved items from MongoDB) */}
      {!loading && latest.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-14">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Latest Arrivals
              </h2>
              <p className="mt-0.5 text-sm text-stone-500">
                Freshly approved items ready to buy in BDT.
              </p>
            </div>
            <Link
              href="/listings?sort=newest"
              prefetch={true}
              className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
            >
              See newest <ArrowRight size={15} />
            </Link>
          </div>
          <StaggerGroup className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {latest.map((l) => (
              <StaggerItem key={l._id}>
                <ListingCard l={l} />
              </StaggerItem>
            ))}
          </StaggerGroup>
        </section>
      )}

      {/* How It Works */}
      <section className="border-y border-stone-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14">
          <h2 className="mb-8 text-center text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            How Bechedaw Works
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [Store, '1. Seller lists an item', 'Approved sellers post photos, ৳ price and condition. Admins review every listing.'],
              [Search, '2. Buyer discovers', 'Search and filter by category, price, condition and location — or ask the Assistant.'],
              [Wallet, '3. Secure checkout', 'Pay safely online. Payment is verified server-side before confirming your order.'],
              [CheckCircle2, '4. Deliver & review', 'Seller ships, buyer confirms delivery, then leaves a verified review.'],
            ].map(([I, t, d]) => {
              const Icon = I as React.ElementType;
              return (
                <div key={t as string} className="px-2 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
                    <Icon size={26} />
                  </div>
                  <h3 className="mt-3 font-bold text-slate-900">{t as string}</h3>
                  <p className="mt-1 text-sm text-stone-500">{d as string}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why Choose Bechedaw (All 5 Pillars) */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14">
        <h2 className="mb-8 text-center text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          Why Choose Bechedaw.com
        </h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {[
            [ShieldCheck, 'Verified Sellers', 'Seller shop applications are reviewed by admins before anyone can list.'],
            [CheckCircle2, 'Moderated Listings', 'Listings stay pending until an admin approves them for the public feed.'],
            [Wallet, 'Secure Payments', 'Server-verified checkout with order & payment tracking — never pay off-platform.'],
            [MessageSquareCheck, 'Community Reviews', 'Only buyers with delivered orders can leave one verified review per order.'],
            [Sparkles, 'AI Shopping Assistant', 'Find real listings faster using our Gemini-powered marketplace assistant.'],
          ].map(([I, t, d]) => {
            const Icon = I as React.ElementType;
            return (
              <div key={t as string} className="card p-5 transition-shadow hover:shadow-md">
                <div className="text-brand-600">
                  <Icon size={26} />
                </div>
                <h3 className="mt-3 font-bold text-slate-900">{t as string}</h3>
                <p className="mt-1 text-sm text-stone-500">{d as string}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-6 rounded-3xl bg-brand-700 p-7 text-white sm:p-10 md:flex-row">
          <div>
            <h3 className="text-xl font-bold sm:text-2xl">Have something to sell?</h3>
            <p className="mt-1 text-sm text-brand-100 sm:text-base">
              Apply as a seller in minutes and reach buyers across Bangladesh.
            </p>
          </div>
          <Link
            href="/become-a-seller"
            prefetch={true}
            className="btn-primary shrink-0 !bg-white !text-brand-800 hover:!bg-brand-50"
          >
            Become a Seller
          </Link>
        </div>
      </section>
    </div>
  );
}