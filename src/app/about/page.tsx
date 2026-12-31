'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Compass,
  Eye,
  FileText,
  Layers,
  MessageSquareCheck,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import {
  FadeIn,
  RevealGrid,
  RevealItem,
  RevealSection,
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

export default function About() {
  const [cats, setCats] = useState<Cat[]>([]);

  useEffect(() => {
    let active = true;
    apiFetch('/categories', {}, false)
      .then((c) => {
        if (!active) return;
        setCats(Array.isArray(c.data) ? c.data : []);
      })
      .catch(() => {
        // Keep graceful fallback categories without blocking the About page.
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="overflow-x-clip">
      {/* Compact Page Heading (no hero/banner) */}
      <div className="mx-auto max-w-7xl px-4 pb-2 pt-8 sm:px-6 sm:pt-10">
        <FadeIn y={8}>
          <div className="max-w-3xl border-b border-stone-200 pb-6">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              About Bechedaw
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-stone-600 sm:text-base">
              <strong className="font-semibold text-slate-900">Bechedaw</strong> (from the Bangla
              word for &ldquo;sold&rdquo;) is a community buy &amp; sell marketplace for Bangladesh
              built around transparent ৳ BDT pricing, admin-reviewed sellers, moderated listings,
              and server-verified Stripe checkout.
            </p>
          </div>
        </FadeIn>
      </div>

      {/* 1. Our Story */}
      <section aria-labelledby="our-story-heading" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Story Narrative */}
          <RevealSection className="min-w-0 lg:col-span-7">
            <span className="section-eyebrow w-fit">Our Story</span>
            <h2
              id="our-story-heading"
              className="mt-4 max-w-2xl text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl"
            >
              Making local online trade more structured and dependable
            </h2>

            <div className="mt-5 max-w-2xl space-y-4 leading-relaxed">
              <p className="text-base font-medium text-slate-700 sm:text-[17px]">
                Buying or selling online within a community often comes with avoidable friction:
                unverified sellers, rushed listings with missing details, and uncertainty around
                sending money off-platform.
              </p>
              <p className="text-sm text-stone-600 sm:text-base">
                Bechedaw was built to replace that guesswork with a straightforward marketplace
                workflow. Seller applications go through admin review before anyone can list, and
                every submitted item stays pending until it is moderated for quality and accuracy.
              </p>
              <p className="text-sm text-stone-600 sm:text-base">
                From browsing everyday essentials and pre-loved finds in BDT to tracking orders,
                downloading printable invoices, and leaving delivered-order reviews, every part of
                the platform is designed to keep both buyers and sellers informed.
              </p>
            </div>

            <div className="mt-7 grid gap-3 border-t border-stone-200/90 pt-6 sm:grid-cols-3">
              {[
                { icon: ShieldCheck, label: 'Every listing reviewed' },
                { icon: UserCheck, label: 'Every seller vetted' },
                { icon: Wallet, label: 'Every payment verified' },
              ].map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="flex items-center gap-2.5 rounded-xl border border-stone-200/80 bg-white px-3.5 py-2.5 shadow-sm"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold leading-snug text-slate-800">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </RevealSection>

          {/* Editorial Brand & Workflow Visual */}
          <RevealSection delay={0.08} className="min-w-0 lg:col-span-5">
            <div className="relative overflow-hidden rounded-3xl border border-brand-900/15 bg-gradient-to-br from-brand-950 via-brand-900 to-emerald-950 p-6 text-white shadow-lg sm:p-8">
              <div
                aria-hidden="true"
                className="bg-grid-subtle pointer-events-none absolute inset-0 opacity-70"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-amber-400/10 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-emerald-400/10 blur-3xl"
              />

              <div className="relative flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    Name &amp; Meaning
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-semibold text-brand-100">
                    <ShoppingBag size={13} className="text-amber-300" aria-hidden="true" />
                    Bechedaw
                  </span>
                </div>

                <div className="mt-6">
                  <p className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                    &ldquo;Bechedaw&rdquo;
                  </p>
                  <p className="mt-2 text-sm font-medium text-brand-100/85">
                    Inspired by the Bangla word for &ldquo;sold&rdquo;.
                  </p>
                </div>

                <div className="mt-6 space-y-2.5 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
                  {[
                    {
                      icon: UserCheck,
                      title: 'Admin-reviewed sellers',
                      sub: 'Applications checked before anyone can list',
                    },
                    {
                      icon: ShieldCheck,
                      title: 'Moderated public listings',
                      sub: 'Items stay pending until verified for quality',
                    },
                    {
                      icon: Wallet,
                      title: 'Transparent BDT checkout',
                      sub: 'Tracked orders, printable invoices & verified reviews',
                    },
                  ].map(({ icon: Icon, title, sub }) => (
                    <div
                      key={title}
                      className="flex items-start gap-3 rounded-xl bg-white/[0.05] px-3 py-2.5"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600/40 text-amber-300 ring-1 ring-white/10">
                        <Icon size={15} aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white sm:text-sm">{title}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-brand-100/75">{sub}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <blockquote className="mt-6 border-t border-white/15 pt-4 text-sm font-medium leading-relaxed text-brand-100/95">
                  &ldquo;Every listing reviewed. Every seller vetted. Every payment verified.&rdquo;
                </blockquote>
              </div>
            </div>
          </RevealSection>
        </div>
      </section>

      {/* 2. Our Mission & Vision */}
      <section className="border-y border-stone-200/80 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <RevealSection className="mb-6 max-w-2xl">
            <span className="section-eyebrow">Purpose</span>
            <h2 className="mt-3 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              Our Mission &amp; Vision
            </h2>
          </RevealSection>

          <div className="grid gap-5 md:grid-cols-2">
            <RevealSection className="h-full">
              <article className="card flex h-full flex-col p-6 sm:p-7">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-200/80">
                  <Compass size={20} />
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">Our Mission</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600 sm:text-base">
                  Make buying and selling quality new and pre-loved items straightforward,
                  transparent, and trustworthy for everyday people across Bangladesh.
                </p>
              </article>
            </RevealSection>

            <RevealSection delay={0.06} className="h-full">
              <article className="card flex h-full flex-col border-brand-200/80 bg-brand-50/40 p-6 sm:p-7">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm">
                  <Eye size={20} />
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">Our Vision</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-700 sm:text-base">
                  Build a dependable local commerce ecosystem where buyers shop with clarity in BDT
                  and local sellers grow with fair, structured tools.
                </p>
              </article>
            </RevealSection>
          </div>
        </div>
      </section>

      {/* 3. What You Can Do on Bechedaw */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <RevealSection className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="section-eyebrow">Platform Capabilities</span>
            <h2 className="mt-3 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              What You Can Do on Bechedaw
            </h2>
            <p className="mt-1 text-sm text-stone-600 sm:text-base">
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

        <RevealSection delay={0.04} className="mt-5">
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

        <RevealGrid className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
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

      {/* 4. How Bechedaw Works — Buyer & Seller Journeys */}
      <section className="border-y border-stone-200/80 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <RevealSection className="mb-8 max-w-2xl">
            <span className="section-eyebrow">How It Works</span>
            <h2 className="mt-3 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              Clear Journeys for Buyers &amp; Sellers
            </h2>
            <p className="mt-1.5 text-sm text-stone-600 sm:text-base">
              Whether you are shopping for a great find or opening your seller account, every step
              is built to be transparent.
            </p>
          </RevealSection>

          <div className="grid gap-6 lg:grid-cols-2">
            <RevealSection className="h-full">
              <div className="card h-full p-6 sm:p-7">
                <div className="flex items-center gap-3 border-b border-stone-200 pb-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-200/80">
                    <ShoppingBag size={20} />
                  </span>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">For Buyers</h3>
                    <p className="text-xs text-stone-500">From discovery to verified review</p>
                  </div>
                </div>

                <ol className="relative mt-6 space-y-5 before:absolute before:bottom-3 before:left-[17px] before:top-3 before:w-px before:bg-brand-200">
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

            <RevealSection delay={0.06} className="h-full">
              <div className="card h-full p-6 sm:p-7">
                <div className="flex items-center gap-3 border-b border-stone-200 pb-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200/80">
                    <Store size={20} />
                  </span>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">For Sellers</h3>
                    <p className="text-xs text-stone-500">From application to fulfilled orders</p>
                  </div>
                </div>

                <ol className="relative mt-6 space-y-5 before:absolute before:bottom-3 before:left-[17px] before:top-3 before:w-px before:bg-amber-200">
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

      {/* 5. Why Choose Bechedaw */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <RevealSection className="mb-6 max-w-2xl">
          <span className="section-eyebrow">Built-in Safeguards</span>
          <h2 className="mt-3 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Why Choose Bechedaw
          </h2>
          <p className="mt-1 text-sm text-stone-600 sm:text-base">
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

      {/* 6. Clean Next Steps Section */}
      <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6">
        <RevealSection>
          <div className="card flex flex-col gap-5 p-6 sm:p-7 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                Explore the marketplace or start selling
              </h2>
              <p className="mt-1 text-sm text-stone-600">
                Browse moderated listings in BDT, apply for a seller account, or reach out through
                our contact page.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link href="/listings" prefetch={true} className="btn-primary btn-sm">
                Browse Listings <ArrowRight size={14} />
              </Link>
              <Link href="/become-a-seller" prefetch={true} className="btn-outline btn-sm">
                Become a Seller
              </Link>
              <Link href="/contact" prefetch={true} className="btn-ghost btn-sm">
                Contact Us
              </Link>
            </div>
          </div>
        </RevealSection>
      </section>
    </div>
  );
}
