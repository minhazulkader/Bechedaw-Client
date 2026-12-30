'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  MessageSquareCheck,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Wallet,
} from 'lucide-react';
import { apiFetch, fmtBDT } from '@/lib/api';
import { ListingCard, SkeletonGrid, ErrorBox, Empty, type Listing } from '@/components/ui';
import {
  FadeIn,
  RevealGrid,
  RevealItem,
  RevealSection,
  ScaleIn,
} from '@/components/motion';
import { useRealtimeSync } from '@/lib/realtime';

type Cat = { _id: string; name: string; icon?: string; description?: string };

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: Compass,
    title: 'Discover Products',
    description: "Explore products across Bechedaw's categories.",
    accent: 'from-emerald-500 to-teal-600',
    ring: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  },
  {
    step: '02',
    icon: Sparkles,
    title: 'Find Your Choice',
    description: 'View product details, images, prices and availability.',
    accent: 'from-sky-500 to-cyan-600',
    ring: 'bg-sky-50 text-sky-700 ring-sky-200',
  },
  {
    step: '03',
    icon: ShoppingBag,
    title: 'Buy or Sell',
    description:
      'Buyers can purchase products; sellers can create listings and manage their products.',
    accent: 'from-amber-500 to-orange-500',
    ring: 'bg-amber-50 text-amber-700 ring-amber-200',
  },
  {
    step: '04',
    icon: PackageCheck,
    title: 'Track with Confidence',
    description: 'Users can follow their orders and check order updates.',
    accent: 'from-violet-500 to-indigo-600',
    ring: 'bg-violet-50 text-violet-700 ring-violet-200',
  },
] as const;

const PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Verified Sellers',
    desc: 'Seller shop applications are reviewed by admins before anyone can list.',
  },
  {
    icon: CheckCircle2,
    title: 'Moderated Listings',
    desc: 'Listings stay pending until an admin approves them for the public feed.',
  },
  {
    icon: Wallet,
    title: 'Secure Payments',
    desc: 'Server-verified BDT checkout with order and payment tracking — never pay off-platform.',
  },
  {
    icon: MessageSquareCheck,
    title: 'Community Reviews',
    desc: 'Only buyers with delivered orders can leave one verified review per order.',
  },
  {
    icon: Sparkles,
    title: 'AI Shopping Assistant',
    desc: 'Find real listings faster using our Gemini-powered marketplace assistant.',
  },
] as const;

function pickDiverseHeroItems(items: Listing[], limit = 4): Listing[] {
  const picked: Listing[] = [];
  const usedIds = new Set<string>();
  const usedCats = new Set<string>();

  for (const item of items) {
    if (picked.length >= limit) break;
    const catKey = item.category?._id || item.category?.name || '';
    if (catKey && !usedCats.has(catKey)) {
      picked.push(item);
      usedIds.add(item._id);
      usedCats.add(catKey);
    }
  }

  for (const item of items) {
    if (picked.length >= limit) break;
    if (!usedIds.has(item._id)) {
      picked.push(item);
      usedIds.add(item._id);
    }
  }

  return picked;
}

function HeroShowcase({
  items,
  loading,
}: {
  items: Listing[];
  loading: boolean;
}) {
  const showcase = pickDiverseHeroItems(items, 4);

  if (loading) {
    return (
      <div className="rounded-3xl border border-stone-200/90 bg-stone-100/80 p-3.5 sm:p-4">
        <div className="flex items-center justify-between px-1">
          <div className="h-3.5 w-36 animate-pulse rounded-full bg-stone-200" />
          <div className="h-3.5 w-16 animate-pulse rounded-full bg-stone-200" />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-stone-200/80 bg-white p-2.5 sm:p-3"
            >
              <div className="aspect-[4/3] w-full animate-pulse rounded-xl bg-stone-100" />
              <div className="mt-2.5 h-2.5 w-16 animate-pulse rounded bg-stone-100" />
              <div className="mt-1.5 h-3.5 w-4/5 animate-pulse rounded bg-stone-200/80" />
              <div className="mt-1.5 h-3.5 w-1/2 animate-pulse rounded bg-stone-200" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (showcase.length === 0) {
    return (
      <div className="rounded-3xl border border-stone-200 bg-stone-50 p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
          Why Bechedaw.com
        </p>
        <h2 className="mt-1 text-lg font-bold text-slate-900 sm:text-xl">
          Built for safer local trade
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          {PILLARS.slice(0, 4).map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-start gap-3">
              <span className="mt-0.5 shrink-0 rounded-xl bg-brand-50 p-2 text-brand-700 ring-1 ring-brand-200/70">
                <Icon size={18} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">{title}</p>
                <p className="text-xs leading-relaxed text-stone-600">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-stone-200/90 bg-stone-100/75 p-3 sm:p-4">
      <div className="flex items-center justify-between gap-3 px-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
          Curated Across Categories
        </p>
        <Link
          href="/listings"
          prefetch={true}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand-700 transition-colors hover:text-brand-900"
        >
          Explore all <ArrowRight size={13} />
        </Link>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:gap-3">
        {showcase.map((item, idx) => (
          <Link
            key={item._id}
            href={`/listings/${item.slug || item._id}`}
            prefetch={true}
            className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md sm:p-3"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-white">
              <Image
                src={
                  item.images?.[0] ||
                  'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=600'
                }
                alt={item.title}
                fill
                priority={idx < 2}
                sizes="(max-width: 1023px) 46vw, 22vw"
                className="object-contain p-1.5 transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                unoptimized
              />
            </div>
            <div className="mt-2.5 min-w-0">
              <p className="truncate text-[11px] font-medium text-stone-500">
                {item.category?.name || 'Marketplace'}
              </p>
              <p className="mt-0.5 truncate text-xs font-semibold text-slate-900 transition-colors group-hover:text-brand-800 sm:text-sm">
                {item.title}
              </p>
              <p className="mt-1 text-xs font-extrabold text-brand-700 sm:text-sm">
                {fmtBDT(item.price)}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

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
    <div className="overflow-x-clip">
      {/* A. Hero Section */}
      <section className="relative border-b border-stone-200/90 bg-gradient-to-b from-stone-50/70 via-white to-white">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-12 lg:gap-12 lg:py-14">
          <div className="min-w-0 lg:col-span-6">
            <FadeIn y={6} delay={0}>
              <span className="inline-flex items-center gap-2 rounded-full border border-brand-200/90 bg-brand-50/80 px-3.5 py-1 text-xs font-semibold text-brand-800">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-brand-600" />
                Bangladesh Community Marketplace
              </span>
            </FadeIn>

            <FadeIn y={12} delay={0.05}>
              <h1 className="mt-4 text-3xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-[3.25rem]">
                Shop quality finds from verified sellers in{' '}
                <span className="text-brand-700">BDT.</span>
              </h1>
            </FadeIn>

            <FadeIn y={10} delay={0.1}>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-stone-600 sm:text-base md:text-[17px]">
                Discover electronics, fashion, home essentials, and more from approved sellers
                across Bangladesh — with moderated listings, clear ৳ pricing, and server-verified
                checkout.
              </p>
            </FadeIn>

            <FadeIn y={8} delay={0.15}>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Link
                  href="/listings"
                  prefetch={true}
                  className="btn-primary group min-h-[46px] w-full sm:w-auto sm:!px-7"
                >
                  Browse Products
                  <ArrowRight
                    size={16}
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  />
                </Link>
                <Link
                  href="/become-a-seller"
                  prefetch={true}
                  className="btn-outline min-h-[46px] w-full !border-stone-300 !bg-white !text-slate-800 hover:!border-brand-600 hover:!bg-brand-50/60 hover:!text-brand-800 sm:w-auto sm:!px-6"
                >
                  <Store size={16} /> Start Selling
                </Link>
              </div>
            </FadeIn>

            {cats.length > 0 && (
              <FadeIn y={8} delay={0.2}>
                <div className="mt-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                    Shop by category
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {cats.slice(0, 6).map((c) => (
                      <Link
                        key={c._id}
                        href={`/listings?category=${c._id}`}
                        prefetch={true}
                        className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
                      >
                        {c.name}
                      </Link>
                    ))}
                  </div>
                </div>
              </FadeIn>
            )}

            <FadeIn y={6} delay={0.24}>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-stone-200/80 pt-4 text-xs font-medium text-stone-600">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={15} className="shrink-0 text-brand-600" />
                  Admin-moderated listings
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Wallet size={15} className="shrink-0 text-brand-600" />
                  Server-verified BDT checkout
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={15} className="shrink-0 text-brand-600" />
                  Delivered-order reviews
                </span>
              </div>
            </FadeIn>
          </div>

          <ScaleIn delay={0.1} className="min-w-0 lg:col-span-6">
            <HeroShowcase items={featured} loading={loading} />
          </ScaleIn>
        </div>
      </section>

      {/* B. Popular Categories */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
        <RevealSection className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="section-eyebrow">Explore Catalog</span>
            <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Popular Categories
            </h2>
            <p className="mt-1 text-sm text-stone-500">
              Live categories from the Bechedaw catalogue.
            </p>
          </div>
          <Link
            href="/categories"
            prefetch={true}
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-900 hover:underline"
          >
            All categories <ArrowRight size={15} />
          </Link>
        </RevealSection>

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
          <RevealGrid className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
            {cats.slice(0, 6).map((c) => (
              <RevealItem key={c._id}>
                <Link
                  href={`/listings?category=${c._id}`}
                  prefetch={true}
                  className="card group flex h-full flex-col items-center justify-center p-5 text-center transition-all duration-200 hover:-translate-y-1 hover:border-brand-300 hover:bg-brand-50/40 hover:shadow-md"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100 text-2xl transition-transform duration-200 group-hover:scale-110 group-hover:bg-white group-hover:shadow-sm">
                    {c.icon || '🏷️'}
                  </span>
                  <p className="mt-3 text-sm font-semibold text-slate-900 transition-colors group-hover:text-brand-800">
                    {c.name}
                  </p>
                </Link>
              </RevealItem>
            ))}
          </RevealGrid>
        ) : (
          !err && <Empty msg="No categories available yet." />
        )}
      </section>

      {/* C. Featured Products (8 items) */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 sm:pb-16">
        <RevealSection className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="section-eyebrow">
              <Sparkles size={12} /> Curated Picks
            </span>
            <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Featured Products
            </h2>
            <p className="mt-1 text-sm text-stone-500">
              Hand-picked approved items from verified sellers across Bangladesh.
            </p>
          </div>
          <Link
            href="/listings"
            prefetch={true}
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-900 hover:underline"
          >
            View all products <ArrowRight size={15} />
          </Link>
        </RevealSection>

        {loading ? (
          <SkeletonGrid count={8} />
        ) : featured.length ? (
          <RevealGrid className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {featured.map((l) => (
              <RevealItem key={l._id}>
                <ListingCard l={l} />
              </RevealItem>
            ))}
          </RevealGrid>
        ) : (
          <div className="card p-8 text-center">
            <p className="font-semibold text-slate-800">No featured products right now</p>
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

      {/* D. Latest Arrivals */}
      {!loading && latest.length > 0 && (
        <section className="border-y border-stone-200/80 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
            <RevealSection className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="section-eyebrow">Fresh In</span>
                <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  Latest Arrivals
                </h2>
                <p className="mt-1 text-sm text-stone-500">
                  Freshly approved items ready to buy in BDT.
                </p>
              </div>
              <Link
                href="/listings?sort=newest"
                prefetch={true}
                className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-900 hover:underline"
              >
                See newest <ArrowRight size={15} />
              </Link>
            </RevealSection>
            <RevealGrid className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {latest.map((l) => (
                <RevealItem key={l._id}>
                  <ListingCard l={l} />
                </RevealItem>
              ))}
            </RevealGrid>
          </div>
        </section>
      )}

      {/* E. How Bechedaw Works (4 numbered cards) */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-50/60 via-stone-50 to-stone-50">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <RevealSection className="mx-auto mb-10 max-w-2xl text-center">
            <span className="section-eyebrow">Simple Process</span>
            <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              How Bechedaw Works
            </h2>
            <p className="mt-2 text-sm text-stone-600 sm:text-base">
              Four straightforward steps to discover, trade, and track orders on Bechedaw.
            </p>
          </RevealSection>

          <RevealGrid
            stagger={0.07}
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {HOW_IT_WORKS.map(({ step, icon: Icon, title, description, accent, ring }) => (
              <RevealItem key={step}>
                <article className="card group relative flex h-full flex-col overflow-hidden border-stone-200/90 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-brand-300 hover:shadow-[0_16px_34px_-14px_rgba(4,120,87,0.2)]">
                  <div
                    aria-hidden="true"
                    className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${accent} opacity-80 transition-opacity group-hover:opacity-100`}
                  />
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl ring-1 transition-transform duration-300 group-hover:scale-105 ${ring}`}
                    >
                      <Icon size={22} />
                    </span>
                    <span className="text-3xl font-black tracking-tight text-stone-200 transition-colors duration-300 group-hover:text-brand-200">
                      {step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-slate-900">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-600">{description}</p>
                </article>
              </RevealItem>
            ))}
          </RevealGrid>
        </div>
      </section>

      {/* F. Why Choose Bechedaw + Seller CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-6 pt-4 sm:px-6 sm:pb-10 sm:pt-8">
        <RevealSection className="mx-auto mb-9 max-w-2xl text-center">
          <span className="section-eyebrow">Built for Trust</span>
          <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Why Choose Bechedaw.com
          </h2>
        </RevealSection>

        <RevealGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {PILLARS.map(({ icon: Icon, title, desc }) => (
            <RevealItem key={title}>
              <div className="card group h-full p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700 transition-colors group-hover:bg-brand-700 group-hover:text-white">
                  <Icon size={22} />
                </span>
                <h3 className="mt-3.5 font-bold text-slate-900">{title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-500 sm:text-sm">
                  {desc}
                </p>
              </div>
            </RevealItem>
          ))}
        </RevealGrid>

        <RevealSection className="mt-14">
          <div className="relative overflow-hidden rounded-3xl bg-brand-900 p-7 text-white shadow-xl sm:p-10 md:flex md:items-center md:justify-between md:gap-8">
            <div
              aria-hidden="true"
              className="bg-grid-subtle pointer-events-none absolute inset-0 opacity-40"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl"
            />
            <div className="relative">
              <h3 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                Ready to sell on Bechedaw?
              </h3>
              <p className="mt-1.5 max-w-xl text-sm text-brand-100/90 sm:text-base">
                Apply as a seller, upload product photos, and reach buyers across Bangladesh.
              </p>
            </div>
            <div className="relative mt-6 flex flex-col gap-3 sm:flex-row md:mt-0 md:shrink-0">
              <Link
                href="/become-a-seller"
                prefetch={true}
                className="btn-primary min-h-[46px] !bg-amber-400 !text-stone-950 hover:!bg-amber-300"
              >
                Become a Seller <ArrowRight size={16} />
              </Link>
              <Link
                href="/listings"
                prefetch={true}
                className="btn-ghost min-h-[46px] border border-white/25 !bg-white/10 !text-white hover:!bg-white/20"
              >
                Browse Listings
              </Link>
            </div>
          </div>
        </RevealSection>
      </section>
    </div>
  );
}
