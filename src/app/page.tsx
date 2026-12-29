'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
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

type Cat = { _id: string; name: string; icon?: string; description?: string };

export default function Home() {
  const [featured, setFeatured] = useState<Listing[]>([]);
  const [cats, setCats] = useState<Cat[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [f, c] = await Promise.all([
          apiFetch('/listings/featured', {}, false),
          apiFetch('/categories', {}, false),
        ]);
        setFeatured(Array.isArray(f.data) ? f.data : []);
        setCats(Array.isArray(c.data) ? c.data : []);
      } catch (e) {
        setErr((e as Error).message || 'Could not load marketplace data.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:py-20 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-amber-300 ring-1 ring-white/15">
              <MapPin size={13} /> Trusted Community Marketplace across Bangladesh
            </span>
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl"
            >
              Buy &amp; sell pre-loved goods,{' '}
              <span className="text-amber-400">safely in BDT.</span>
            </motion.h1>
            <p className="mt-4 max-w-xl text-base text-emerald-100/90 sm:text-lg">
              Discover verified phones, laptops, bikes, furniture and daily essentials from real
              sellers — with admin-moderated listings, ৳ pricing, and server-verified checkout.
            </p>

            <form
              action="/listings"
              className="mt-7 flex max-w-xl items-center gap-2 rounded-full bg-white p-1.5 shadow-xl"
            >
              <span className="pl-3 text-stone-400">
                <Search size={18} />
              </span>
              <input
                name="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search iPhone, Honda, laptop, sofa…"
                className="min-w-0 flex-1 text-sm text-stone-900 outline-none"
              />
              <button className="btn-primary shrink-0 !rounded-full !px-5 !py-2.5">
                Search
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/listings"
                className="btn-primary !bg-amber-400 !text-stone-950 hover:!bg-amber-300"
              >
                Browse Listings <ArrowRight size={16} />
              </Link>
              <Link
                href="/become-a-seller"
                className="btn-ghost border border-white/25 !bg-white/10 !text-white hover:!bg-white/20"
              >
                Start Selling
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                Why Bechedaw.com
              </p>
              <h2 className="mt-1 text-xl font-bold">Built for safer local trade</h2>
              <div className="mt-5 space-y-4">
                {[
                  [ShieldCheck, 'Admin-approved sellers', 'Every seller application is reviewed before listing.'],
                  [CheckCircle2, 'Moderated listings', 'Listings are checked before going public in the catalogue.'],
                  [Wallet, 'Protected BDT checkout', 'Prices are verified server-side against MongoDB records.'],
                  [Sparkles, 'AI Shopping Assistant', 'Ask in natural language and get real matching listings.'],
                ].map(([I, title, desc]) => {
                  const Icon = I as React.ElementType;
                  return (
                    <div key={title as string} className="flex items-start gap-3">
                      <span className="mt-0.5 rounded-xl bg-emerald-500/20 p-2 text-amber-300">
                        <Icon size={18} />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-white">{title as string}</p>
                        <p className="text-xs text-emerald-100/80">{desc as string}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Categories */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Popular Categories</h2>
            <p className="text-stone-500">Live categories from the Bechedaw catalogue.</p>
          </div>
          <Link href="/categories" className="text-sm font-semibold text-emerald-700 hover:underline">
            All categories →
          </Link>
        </div>

        {err && <ErrorBox msg={err} />}

        {loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card h-28 animate-pulse bg-stone-100" />
            ))}
          </div>
        ) : cats.length ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {cats.slice(0, 6).map((c) => (
              <Link
                key={c._id}
                href={`/listings?category=${c._id}`}
                className="card flex flex-col items-center justify-center p-5 text-center transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
              >
                <div className="text-3xl">{c.icon || '🏷️'}</div>
                <p className="mt-2 text-sm font-semibold text-slate-900">{c.name}</p>
              </Link>
            ))}
          </div>
        ) : (
          !err && <Empty msg="No categories available yet." />
        )}
      </section>

      {/* Featured Listings */}
      <section className="mx-auto max-w-7xl px-4 pb-14">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Featured Listings</h2>
            <p className="text-stone-500">Hand-picked approved items from verified sellers.</p>
          </div>
          <Link
            href="/listings"
            className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline"
          >
            View all <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <SkeletonGrid />
        ) : featured.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {featured.map((l) => (
              <ListingCard key={l._id} l={l} />
            ))}
          </div>
        ) : (
          <div className="card p-8 text-center">
            <p className="font-semibold text-slate-800">No featured listings right now</p>
            <p className="mt-1 text-sm text-stone-500">
              Explore all approved items in the marketplace or list your first item.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <Link href="/listings" className="btn-primary !py-2">
                Browse Listings
              </Link>
              <Link href="/become-a-seller" className="btn-outline !py-2">
                Start Selling
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* How It Works */}
      <section className="border-y bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <h2 className="mb-8 text-center text-2xl font-bold text-slate-900">How Bechedaw Works</h2>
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
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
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
      <section className="mx-auto max-w-7xl px-4 py-14">
        <h2 className="mb-8 text-center text-2xl font-bold text-slate-900">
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
              <div key={t as string} className="card p-5">
                <div className="text-emerald-600">
                  <Icon size={26} />
                </div>
                <h3 className="mt-3 font-bold text-slate-900">{t as string}</h3>
                <p className="mt-1 text-sm text-stone-500">{d as string}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-6 rounded-3xl bg-emerald-700 p-8 text-white sm:p-10 md:flex-row">
          <div>
            <h3 className="text-2xl font-bold">Have something to sell?</h3>
            <p className="mt-1 text-emerald-100">
              Apply as a seller in minutes and reach buyers across Bangladesh.
            </p>
          </div>
          <Link href="/become-a-seller" className="btn-primary shrink-0 !bg-white !text-emerald-700">
            Become a Seller
          </Link>
        </div>
      </section>
    </div>
  );
}