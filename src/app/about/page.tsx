'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Eye,
  FileText,
  Layers,
  MessageSquareCheck,
  PackageCheck,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { apiFetch, fmtBDT } from '@/lib/api';
import { type Listing } from '@/components/ui';
import {
  FadeIn,
  RevealGrid,
  RevealItem,
  RevealSection,
  ScaleIn,
} from '@/components/motion';

type Cat = { _id: string; name: string; icon?: string; description?: string };

const FALLBACK_CATEGORIES = [
  'Computers & Laptops',
  'Electronics',
  'Fashion & Clothing',
  'Home & Living',
  'Mobile & Accessories',
  'Sports & Outdoors',
];

const CAPABILITIES = [
  {
    icon: Search,
    title: 'Browse, Filter & Save',
    desc: 'Filter approved items by category, price range, condition, and sort order, or save favorites to your wishlist.',
  },
  {
    icon: Layers,
    title: 'Dedicated Dashboards',
    desc: 'Purpose-built Buyer, Seller, and Admin dashboards keep orders, listings, approvals, and notifications organized.',
  },
  {
    icon: FileText,
    title: 'Order Tracking & Invoices',
    desc: 'Follow order progress from pending through delivered and view clear, printable HTML invoices for every order.',
  },
  {
    icon: Sparkles,
    title: 'AI Shopping Assistant',
    desc: 'Ask Bechedaw Assistant for product suggestions grounded directly in real, approved marketplace listings.',
  },
] as const;

const BUYER_STEPS = [
  {
    step: '01',
    title: 'Discover approved items',
    desc: 'Browse categories, inspect real product photos, check stock, and compare prices clearly in BDT.',
  },
  {
    step: '02',
    title: 'Checkout securely in BDT',
    desc: 'Pay through Stripe Checkout with server-side payment verification and automatic order creation.',
  },
  {
    step: '03',
    title: 'Track delivery & invoice',
    desc: 'Follow status updates from pending to confirmed, shipped, and delivered inside your dashboard.',
  },
  {
    step: '04',
    title: 'Share a verified review',
    desc: 'Once an order is delivered, leave one authentic review per order to help other buyers decide.',
  },
] as const;

const SELLER_STEPS = [
  {
    step: '01',
    title: 'Register & submit shop details',
    desc: 'Create a seller account or apply from your buyer profile with your basic shop information.',
  },
  {
    step: '02',
    title: 'Complete admin review',
    desc: 'Admin approval ensures only reviewed seller shops can publish items to the public marketplace.',
  },
  {
    step: '03',
    title: 'Publish moderated listings',
    desc: 'Upload photos, set your ৳ price and stock, and go live once your listing passes moderation.',
  },
  {
    step: '04',
    title: 'Fulfill orders & build trust',
    desc: 'Manage incoming orders, update shipment statuses, and earn verified reviews from buyers.',
  },
] as const;

const SAFEGUARDS = [
  {
    icon: UserCheck,
    title: 'Verified Sellers',
    desc: 'Seller shop applications are reviewed by admins before publishing rights are granted.',
  },
  {
    icon: ShieldCheck,
    title: 'Moderated Listings',
    desc: 'Every new listing remains pending until an admin approves it for public browsing.',
  },
  {
    icon: Wallet,
    title: 'Server-Verified Checkout',
    desc: 'Payment amounts, currencies, and order fulfillment are verified server-side with Stripe.',
  },
  {
    icon: MessageSquareCheck,
    title: 'Delivered-Order Reviews',
    desc: 'Only buyers with delivered orders can submit reviews, preventing unverified ratings.',
  },
] as const;

function pickDiverseItems(items: Listing[], limit = 3): Listing[] {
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

export default function About() {
  const [cats, setCats] = useState<Cat[]>([]);
  const [featured, setFeatured] = useState<Listing[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch('/categories', {}, false),
      apiFetch('/listings/featured', {}, false),
    ])
      .then(([c, f]) => {
        if (!active) return;
        setCats(Array.isArray(c.data) ? c.data : []);
        setFeatured(Array.isArray(f.data) ? f.data : []);
      })
      .catch(() => {
        // Keep graceful fallback UI without blocking the About page.
      });
    return () => {
      active = false;
    };
  }, []);

  const showcase = pickDiverseItems(featured, 3);
  const primary = showcase[0];
  const secondary = showcase.slice(1, 3);

  return (
    <div className="overflow-x-clip">
      {/* 1. Brand Introduction */}
      <section className="border-b border-stone-200 bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:py-20">
          <div className="min-w-0 lg:col-span-7">
            <FadeIn y={6} delay={0}>
              <span className="section-eyebrow">About Bechedaw</span>
            </FadeIn>
            <FadeIn y={12} delay={0.05}>
              <h1 className="mt-4 text-3xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl">
                A trusted community marketplace for buying &amp; selling across{' '}
                <span className="text-brand-700">Bangladesh.</span>
              </h1>
            </FadeIn>
            <FadeIn y={10} delay={0.1}>
              <p className="mt-5 max-w-2xl text-sm leading-relaxed text-stone-600 sm:text-base md:text-lg">
                <strong className="font-semibold text-slate-900">Bechedaw</strong> (from the
                Bangla word for &ldquo;sold&rdquo;) connects everyday buyers and approved sellers
                in one organized marketplace — built around clear ৳ pricing, moderated listings,
                and server-verified checkout.
              </p>
            </FadeIn>
            <FadeIn y={8} delay={0.16}>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/listings"
                  prefetch={true}
                  className="btn-primary group min-h-[46px] w-full sm:w-auto sm:!px-7"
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
                  className="btn-outline min-h-[46px] w-full !border-stone-300 !bg-white !text-slate-800 hover:!border-brand-600 hover:!bg-brand-50/60 hover:!text-brand-800 sm:w-auto sm:!px-6"
                >
                  <Store size={16} /> Start Selling
                </Link>
              </div>
            </FadeIn>
          </div>

          <ScaleIn delay={0.12} className="min-w-0 lg:col-span-5">
            {showcase.length > 0 ? (
              <div className="rounded-3xl border border-stone-200/90 bg-stone-100/75 p-3.5 sm:p-4">
                <div className="grid grid-cols-2 gap-3">
                  {primary && (
                    <Link
                      href={`/listings/${primary.slug || primary._id}`}
                      prefetch={true}
                      className="group col-span-2 overflow-hidden rounded-2xl border border-stone-200/90 bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md"
                    >
                      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-white">
                        <Image
                          src={
                            primary.images?.[0] ||
                            'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800'
                          }
                          alt={primary.title}
                          fill
                          priority
                          sizes="(max-width: 1023px) 92vw, 38vw"
                          className="object-contain p-1.5 transition-transform duration-300 group-hover:scale-[1.03]"
                          unoptimized
                        />
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-medium text-stone-500">
                            {primary.category?.name || 'Marketplace'}
                          </p>
                          <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-brand-800">
                            {primary.title}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-extrabold text-brand-700">
                          {fmtBDT(primary.price)}
                        </span>
                      </div>
                    </Link>
                  )}

                  {secondary.map((item) => (
                    <Link
                      key={item._id}
                      href={`/listings/${item.slug || item._id}`}
                      prefetch={true}
                      className="group overflow-hidden rounded-2xl border border-stone-200/90 bg-white p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-white">
                        <Image
                          src={
                            item.images?.[0] ||
                            'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=500'
                          }
                          alt={item.title}
                          fill
                          sizes="(max-width: 1023px) 46vw, 18vw"
                          className="object-contain p-1 transition-transform duration-300 group-hover:scale-[1.03]"
                          unoptimized
                        />
                      </div>
                      <p className="mt-2 truncate text-xs font-semibold text-slate-900 group-hover:text-brand-800">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs font-extrabold text-brand-700">
                        {fmtBDT(item.price)}
                      </p>
                    </Link>
                  ))}
                </div>
                <p className="mt-3 px-1 text-center text-[11px] font-medium text-stone-500">
                  Real approved listings from Bechedaw sellers
                </p>
              </div>
            ) : (
              <div className="rounded-3xl border border-stone-200 bg-stone-50 p-6 sm:p-8">
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
                  Built for Bangladesh
                </p>
                <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
                  Clear, moderated buying and selling.
                </h2>
                <ul className="mt-5 space-y-3 text-sm text-stone-600">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-brand-600" />
                    <span>Admin-reviewed seller applications and moderated public listings</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-brand-600" />
                    <span>Transparent BDT (৳) pricing with server-verified Stripe checkout</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-brand-600" />
                    <span>Order tracking, printable invoices, and delivered-order reviews</span>
                  </li>
                </ul>
              </div>
            )}
          </ScaleIn>
        </div>
      </section>

      {/* 2. Our Story */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
        <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
          <RevealSection className="lg:col-span-5">
            <div className="flex h-full flex-col justify-between rounded-3xl bg-brand-950 p-7 text-white sm:p-8">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  Name &amp; Meaning
                </span>
                <p className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl">
                  &ldquo;Bechedaw&rdquo;
                </p>
                <p className="mt-2 text-sm font-medium text-brand-100/85">
                  Inspired by the Bangla word for &ldquo;sold&rdquo;.
                </p>
              </div>
              <p className="mt-8 border-t border-white/15 pt-5 text-sm leading-relaxed text-brand-100/90 sm:text-base">
                &ldquo;Every listing reviewed. Every seller vetted. Every payment verified.&rdquo;
              </p>
            </div>
          </RevealSection>

          <RevealSection delay={0.08} className="flex flex-col justify-center lg:col-span-7">
            <span className="section-eyebrow w-fit">Our Story</span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Making local online trade more structured and dependable
            </h2>
            <div className="mt-4 space-y-4 text-sm leading-relaxed text-stone-600 sm:text-base">
              <p>
                Buying or selling online within a community often comes with avoidable friction:
                unverified sellers, rushed listings with missing details, and uncertainty around
                sending money off-platform.
              </p>
              <p>
                Bechedaw was built to replace that guesswork with a straightforward marketplace
                workflow. Seller applications go through admin review before anyone can list, and
                every submitted item stays pending until it is moderated for quality and accuracy.
              </p>
              <p>
                From browsing everyday essentials and pre-loved finds in BDT to tracking orders,
                downloading printable invoices, and leaving delivered-order reviews, every part of
                the platform is designed to keep both buyers and sellers informed.
              </p>
            </div>
          </RevealSection>
        </div>
      </section>

      {/* 3. Our Mission & Vision */}
      <section className="border-y border-stone-200/80 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
          <RevealSection className="mb-8 max-w-2xl">
            <span className="section-eyebrow">Purpose</span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Our Mission &amp; Vision
            </h2>
          </RevealSection>

          <div className="grid gap-6 md:grid-cols-2">
            <RevealSection>
              <article className="h-full overflow-hidden rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-200/80">
                  <Compass size={22} />
                </div>
                <h3 className="mt-5 text-xl font-bold text-slate-900">Our Mission</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-stone-600 sm:text-base">
                  Make buying and selling quality new and pre-loved items straightforward,
                  transparent, and trustworthy for everyday people across Bangladesh.
                </p>
              </article>
            </RevealSection>

            <RevealSection delay={0.08}>
              <article className="h-full overflow-hidden rounded-2xl border border-brand-200/80 bg-brand-50/50 p-6 shadow-sm sm:p-8">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-700 text-white shadow-sm">
                  <Eye size={22} />
                </div>
                <h3 className="mt-5 text-xl font-bold text-slate-900">Our Vision</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-stone-700 sm:text-base">
                  Build a dependable local commerce ecosystem where buyers shop with clarity in BDT
                  and local sellers grow with fair, structured tools.
                </p>
              </article>
            </RevealSection>
          </div>
        </div>
      </section>

      {/* 4. What You Can Do on Bechedaw */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
        <RevealSection className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="section-eyebrow">Platform Capabilities</span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              What You Can Do on Bechedaw
            </h2>
            <p className="mt-1.5 text-sm text-stone-600 sm:text-base">
              Shop across everyday categories and manage your activity from role-specific tools.
            </p>
          </div>
          <Link
            href="/categories"
            prefetch={true}
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-900 hover:underline"
          >
            Explore categories <ArrowRight size={15} />
          </Link>
        </RevealSection>

        {/* Live 6-category strip with verified fallback */}
        <RevealSection delay={0.05} className="mt-6">
          <div className="flex flex-wrap gap-2">
            {cats.length > 0
              ? cats.slice(0, 6).map((c) => (
                  <Link
                    key={c._id}
                    href={`/listings?category=${c._id}`}
                    prefetch={true}
                    className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800 sm:text-sm"
                  >
                    {c.icon && <span aria-hidden="true">{c.icon}</span>}
                    {c.name}
                  </Link>
                ))
              : FALLBACK_CATEGORIES.map((name) => (
                  <Link
                    key={name}
                    href="/categories"
                    prefetch={true}
                    className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800 sm:text-sm"
                  >
                    {name}
                  </Link>
                ))}
          </div>
        </RevealSection>

        <RevealGrid className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CAPABILITIES.map(({ icon: Icon, title, desc }) => (
            <RevealItem key={title} className="h-full">
              <article className="card group flex h-full flex-col p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700 transition-colors group-hover:bg-brand-700 group-hover:text-white">
                  <Icon size={20} />
                </span>
                <h3 className="mt-4 text-base font-bold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{desc}</p>
              </article>
            </RevealItem>
          ))}
        </RevealGrid>
      </section>

      {/* 5. How Bechedaw Works — Buyer & Seller Journeys */}
      <section className="border-y border-stone-200/80 bg-gradient-to-b from-brand-50/50 via-stone-50 to-stone-50">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
          <RevealSection className="mx-auto mb-10 max-w-2xl text-center">
            <span className="section-eyebrow">How It Works</span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Clear Journeys for Buyers &amp; Sellers
            </h2>
            <p className="mt-2 text-sm text-stone-600 sm:text-base">
              Whether you are shopping for a great find or opening your seller account, every step
              is built to be transparent.
            </p>
          </RevealSection>

          <div className="grid gap-6 lg:grid-cols-2">
            <RevealSection>
              <div className="card h-full p-6 sm:p-8">
                <div className="flex items-center gap-3 border-b border-stone-200 pb-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-200/80">
                    <ShoppingBag size={20} />
                  </span>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">For Buyers</h3>
                    <p className="text-xs text-stone-500">From discovery to verified review</p>
                  </div>
                </div>

                <ol className="relative mt-6 space-y-6 before:absolute before:bottom-3 before:left-[17px] before:top-3 before:w-px before:bg-brand-200">
                  {BUYER_STEPS.map(({ step, title, desc }) => (
                    <li key={step} className="relative flex items-start gap-4">
                      <span className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-brand-200 bg-white text-xs font-extrabold text-brand-800 shadow-sm">
                        {step}
                      </span>
                      <div className="min-w-0 pt-0.5">
                        <p className="text-sm font-bold text-slate-900">{title}</p>
                        <p className="mt-1 text-sm leading-relaxed text-stone-600">{desc}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </RevealSection>

            <RevealSection delay={0.08}>
              <div className="card h-full p-6 sm:p-8">
                <div className="flex items-center gap-3 border-b border-stone-200 pb-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200/80">
                    <Store size={20} />
                  </span>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">For Sellers</h3>
                    <p className="text-xs text-stone-500">From application to fulfilled orders</p>
                  </div>
                </div>

                <ol className="relative mt-6 space-y-6 before:absolute before:bottom-3 before:left-[17px] before:top-3 before:w-px before:bg-amber-200">
                  {SELLER_STEPS.map(({ step, title, desc }) => (
                    <li key={step} className="relative flex items-start gap-4">
                      <span className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-amber-200 bg-white text-xs font-extrabold text-amber-800 shadow-sm">
                        {step}
                      </span>
                      <div className="min-w-0 pt-0.5">
                        <p className="text-sm font-bold text-slate-900">{title}</p>
                        <p className="mt-1 text-sm leading-relaxed text-stone-600">{desc}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </RevealSection>
          </div>
        </div>
      </section>

      {/* 6. Why Choose Bechedaw */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
        <RevealSection className="mb-8 max-w-2xl">
          <span className="section-eyebrow">Built-in Safeguards</span>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Why Choose Bechedaw
          </h2>
          <p className="mt-1.5 text-sm text-stone-600 sm:text-base">
            Key platform protections that support safer, clearer transactions.
          </p>
        </RevealSection>

        <RevealGrid className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SAFEGUARDS.map(({ icon: Icon, title, desc }) => (
            <RevealItem key={title} className="h-full">
              <div className="card group flex h-full flex-col p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700 transition-colors group-hover:bg-brand-700 group-hover:text-white">
                  <Icon size={21} />
                </span>
                <h3 className="mt-4 font-bold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{desc}</p>
              </div>
            </RevealItem>
          ))}
        </RevealGrid>
      </section>

      {/* 7. Closing Editorial CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-6 sm:px-6 sm:pb-10">
        <RevealSection>
          <div className="rounded-3xl bg-brand-900 p-7 text-white shadow-lg sm:p-10 md:flex md:items-center md:justify-between md:gap-8">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-amber-300 ring-1 ring-white/15">
                <PackageCheck size={13} /> Ready to explore?
              </span>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                Start browsing or open your seller shop on Bechedaw.
              </h2>
              <p className="mt-2 text-sm text-brand-100/90 sm:text-base">
                Have a question first? Visit our contact page to reach out directly.
              </p>
            </div>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap md:mt-0 md:shrink-0">
              <Link
                href="/listings"
                prefetch={true}
                className="btn-primary min-h-[46px] !bg-amber-400 !text-stone-950 hover:!bg-amber-300"
              >
                Browse Listings <ArrowRight size={16} />
              </Link>
              <Link
                href="/become-a-seller"
                prefetch={true}
                className="btn-ghost min-h-[46px] border border-white/25 !bg-white/10 !text-white hover:!bg-white/20"
              >
                Become a Seller
              </Link>
              <Link
                href="/contact"
                prefetch={true}
                className="inline-flex min-h-[46px] items-center justify-center rounded-full px-4 text-sm font-semibold text-brand-100 underline-offset-4 transition-colors hover:text-white hover:underline"
              >
                Contact Us
              </Link>
            </div>
          </div>
        </RevealSection>
      </section>
    </div>
  );
}
