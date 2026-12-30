'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  MapPin,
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

function HeroShowcase({
  items,
  loading,
}: {
  items: Listing[];
  loading: boolean;
}) {
  const showcase = items.slice(0, 3);

  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
        <div className="col-span-2 h-52 animate-pulse rounded-3xl border border-white/10 bg-white/[0.06] sm:h-60" />
        <div className="h-36 animate-pulse rounded-2xl border border-white/10 bg-white/[0.06] sm:h-40" />
        <div className="h-36 animate-pulse rounded-2xl border border-white/10 bg-white/[0.06] sm:h-40" />
      </div>
    );
  }

  if (showcase.length === 0) {
    return (
      <div className="rounded-3xl border border-white/15 bg-white/[0.08] p-5 backdrop-blur-md sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
          Why Bechedaw.com
        </p>
        <h2 className="mt-1 text-lg font-bold sm:text-xl">Built for safer local trade</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          {PILLARS.slice(0, 4).map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-start gap-3">
              <span className="mt-0.5 shrink-0 rounded-xl bg-brand-500/20 p-2 text-amber-300">
                <Icon size={18} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">{title}</p>
                <p className="text-xs text-brand-100/80">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const primary = showcase[0];
  const secondary = showcase.slice(1, 3);

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 rounded-[2.5rem] bg-gradient-to-tr from-emerald-500/20 via-transparent to-amber-400/15 blur-2xl"
      />
      <div className="relative grid grid-cols-2 gap-3.5 sm:gap-4">
        {/* Primary real featured product card */}
        <Link
          href={`/listings/${primary.slug || primary._id}`}
          prefetch={true}
          className="group col-span-2 overflow-hidden rounded-3xl border border-white/15 bg-white/[0.08] p-3 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-amber-300/50 hover:bg-white/[0.12] sm:p-3.5"
        >
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-white">
            <Image
              src={
                primary.images?.[0] ||
                'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=900'
              }
              alt={primary.title}
              fill
              priority
              sizes="(max-width: 1023px) 100vw, 45vw"
              className="object-contain p-3 transition-transform duration-500 ease-out group-hover:scale-105"
              unoptimized
            />
            <span className="badge absolute left-3 top-3 bg-amber-400 text-stone-950 shadow-sm">
              <Sparkles size={11} /> Featured Pick
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 px-1">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white sm:text-base">
                {primary.title}
              </p>
              <p className="truncate text-xs text-brand-100/75">
                {primary.category?.name || 'Marketplace'}
              </p>
            </div>
            <p className="shrink-0 rounded-full bg-amber-400/15 px-3 py-1 text-sm font-extrabold text-amber-300 ring-1 ring-amber-300/30">
              {fmtBDT(primary.price)}
            </p>
          </div>
        </Link>

        {/* Two secondary real featured product cards */}
        {secondary.map((item, idx) => (
          <Link
            key={item._id}
            href={`/listings/${item.slug || item._id}`}
            prefetch={true}
            className={`group overflow-hidden rounded-2xl border border-white/15 bg-white/[0.08] p-2.5 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-emerald-300/50 hover:bg-white/[0.12] ${
              idx === 0 ? 'lg:animate-float-slow' : ''
            }`}
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-white">
              <Image
                src={
                  item.images?.[0] ||
                  'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=600'
                }
                alt={item.title}
                fill
                sizes="(max-width: 1023px) 50vw, 22vw"
                className="object-contain p-2 transition-transform duration-500 ease-out group-hover:scale-105"
                unoptimized
              />
            </div>
            <div className="mt-2 px-0.5">
              <p className="truncate text-xs font-semibold text-white sm:text-sm">
                {item.title}
              </p>
              <p className="mt-0.5 text-xs font-extrabold text-amber-300 sm:text-sm">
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
      <section className="relative overflow-hidden bg-brand-950 text-white">
        <div
          aria-hidden="true"
          className="bg-grid-subtle pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_85%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.28),transparent_48%),radial-gradient(circle_at_bottom_left,rgba(251,191,36,0.12),transparent_46%)]"
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-12 lg:gap-12 lg:py-16">
          <div className="min-w-0 lg:col-span-6">
            <FadeIn y={8} delay={0}>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-amber-300 backdrop-blur-sm">
                <MapPin size={13} className="shrink-0" />
                Trusted Community Marketplace across Bangladesh
              </span>
            </FadeIn>

            <FadeIn y={14} delay={0.07}>
              <h1 className="mt-5 text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.5rem]">
                Buy &amp; sell quality goods,{' '}
                <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-emerald-300 bg-clip-text text-transparent">
                  safely in BDT.
                </span>
              </h1>
            </FadeIn>

            <FadeIn y={12} delay={0.14}>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-brand-100/90 sm:text-base md:text-lg">
                Discover everyday essentials, electronics, fashion, and home items from approved
                sellers — with admin-moderated listings, transparent ৳ pricing, and server-verified
                checkout.
              </p>
            </FadeIn>

            <FadeIn y={10} delay={0.2}>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Link
                  href="/listings"
                  prefetch={true}
                  className="btn-primary group min-h-[48px] w-full !bg-amber-400 !text-stone-950 shadow-lg shadow-amber-500/20 hover:!bg-amber-300 sm:w-auto sm:!px-7"
                >
                  Browse Listings
                  <ArrowRight
                    size={16}
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  />
                </Link>
                <Link
                  href="/become-a-seller"
                  prefetch={true}
                  className="btn-ghost min-h-[48px] w-full border border-white/25 !bg-white/10 !text-white backdrop-blur-sm hover:!bg-white/20 sm:w-auto sm:!px-7"
                >
                  <Store size={16} /> Become a Seller
                </Link>
              </div>
            </FadeIn>

            <FadeIn y={8} delay={0.26}>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-white/10 pt-5 text-xs font-medium text-brand-100/85 sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={15} className="text-emerald-400" /> Admin-moderated listings
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Wallet size={15} className="text-amber-300" /> Server-verified BDT checkout
                </span>
                {cats.length > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 size={15} className="text-emerald-400" /> {cats.length} live
                    categories
                  </span>
                )}
              </div>
            </FadeIn>
          </div>

          <ScaleIn delay={0.14} className="min-w-0 lg:col-span-6">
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
