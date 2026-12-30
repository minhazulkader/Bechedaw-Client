'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/auth-client';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/toast';
import { RevealGrid, RevealItem, RevealSection } from '@/components/motion';
import {
  Store,
  ShieldCheck,
  Wallet,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Camera,
  LogIn,
  UserPlus,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Camera,
    title: 'Create listings',
    desc: 'Upload photos, set your ৳ price, choose condition and location, and submit for quick review.',
  },
  {
    icon: ShieldCheck,
    title: 'Build trust',
    desc: 'Earn a verified seller badge and collect authentic reviews from buyers after delivery.',
  },
  {
    icon: Wallet,
    title: 'Get paid securely',
    desc: 'Accept secure online checkout with server-side payment verification and clear order tracking.',
  },
];

const STEPS = [
  {
    step: '01',
    icon: UserPlus,
    title: 'Create a seller account',
    desc: 'Register as a seller or apply from your existing buyer account.',
  },
  {
    step: '02',
    icon: ClipboardCheck,
    title: 'Admin approval',
    desc: 'Our team reviews your shop details to keep the marketplace safe and trustworthy.',
  },
  {
    step: '03',
    icon: Store,
    title: 'Publish & sell',
    desc: 'Post moderated listings, manage shipments, and reach buyers across Bangladesh.',
  },
];

export default function BecomeSeller() {
  const { data: session, isPending } = useSession();
  const r = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({
    businessName: '',
    businessDescription: '',
    phone: '',
    address: '',
    nidOrDocument: '',
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await apiFetch('/seller-applications', {
        method: 'POST',
        body: JSON.stringify(f),
      });
      toast('Application submitted — pending admin review');
      r.push('/dashboard/user/become-seller');
    } catch (err) {
      toast((err as Error).message, false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {/* Seller Hero */}
      <section className="border-b border-stone-200 bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 text-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-amber-300 ring-1 ring-white/15">
              <Store size={13} /> Seller Onboarding
            </span>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              Turn pre-loved items into{' '}
              <span className="text-amber-400">real sales</span> on Bechedaw.
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-emerald-100/90 sm:text-base md:text-lg">
              Join verified sellers across Bangladesh. Applications are reviewed by admins before
              publishing so buyers can shop with confidence and you can sell smoothly.
            </p>
            {!session && !isPending && (
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <Link
                  href="/register?role=seller"
                  className="btn-primary min-h-[44px] !bg-amber-400 !text-stone-950 hover:!bg-amber-300 sm:!px-6"
                >
                  <UserPlus size={16} /> Register as Seller
                </Link>
                <Link
                  href="/login"
                  className="btn-ghost min-h-[44px] border border-white/25 !bg-white/10 !text-white hover:!bg-white/20 sm:!px-6"
                >
                  <LogIn size={16} /> Login
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
        {/* Core Benefits */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="card flex flex-col p-6 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
                <Icon size={24} />
              </span>
              <h2 className="mt-4 text-lg font-bold text-slate-900">{title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-stone-600">{desc}</p>
            </div>
          ))}
        </div>

        {/* Simple Onboarding Steps */}
        <section
          id="how-selling-works"
          aria-labelledby="how-selling-works-heading"
          className="relative mt-14 overflow-hidden rounded-3xl border border-stone-200/90 bg-gradient-to-b from-brand-50/55 via-white to-stone-50/80 px-5 py-10 sm:px-8 sm:py-12 lg:px-10"
        >
          <RevealSection className="mx-auto max-w-2xl text-center">
            <span className="section-eyebrow">Simple Onboarding</span>
            <h2
              id="how-selling-works-heading"
              className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
            >
              How Selling Works
            </h2>
            <p className="mt-2 text-sm text-stone-600 sm:text-base">
              From creating your seller account to publishing approved listings in three clear
              steps.
            </p>
          </RevealSection>

          <div className="relative mt-9">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-[16.66%] right-[16.66%] top-1/2 hidden h-[2px] -translate-y-1/2 bg-gradient-to-r from-brand-200 via-brand-400/75 to-brand-200 md:block"
            />
            <RevealGrid stagger={0.07} className="relative grid gap-5 md:grid-cols-3 md:gap-6">
              {STEPS.map(({ step, icon: Icon, title, desc }) => (
                <RevealItem key={step} className="h-full">
                  <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-brand-300 hover:shadow-[0_16px_34px_-14px_rgba(4,120,87,0.2)]">
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-500 to-emerald-400 opacity-75 transition-opacity duration-300 group-hover:opacity-100"
                    />
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-brand-800">
                        Step {step}
                      </span>
                      <span className="text-2xl font-black tracking-tight text-stone-200 transition-colors duration-300 group-hover:text-brand-200">
                        {step}
                      </span>
                    </div>
                    <span className="mt-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-200/80 transition-all duration-300 group-hover:scale-105 group-hover:bg-brand-700 group-hover:text-white group-hover:ring-brand-700">
                      <Icon size={22} />
                    </span>
                    <h3 className="mt-4 text-lg font-bold text-slate-900">{title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-stone-600">{desc}</p>
                  </article>
                </RevealItem>
              ))}
            </RevealGrid>
          </div>
        </section>

        {/* Application Form or Auth Prompt */}
        <div className="mt-12">
          {isPending && !session ? (
            <div className="card mx-auto h-40 max-w-2xl animate-pulse bg-stone-100" />
          ) : session ? (
            <form onSubmit={submit} className="card mx-auto max-w-2xl space-y-4 p-6 sm:p-8">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Seller application</h2>
                <p className="mt-1 text-sm text-stone-500">
                  Submit your shop information below. Your account remains safe until approved by
                  an admin.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label">Business name *</label>
                  <input
                    required
                    className="input"
                    value={f.businessName}
                    onChange={(e) => setF({ ...f, businessName: e.target.value })}
                    placeholder="e.g. Dhaka Gadgets Hub"
                  />
                </div>
                <div>
                  <label className="label">Phone *</label>
                  <input
                    required
                    className="input"
                    value={f.phone}
                    onChange={(e) => setF({ ...f, phone: e.target.value })}
                    placeholder="01XXXXXXXXX"
                  />
                </div>
              </div>
              <div>
                <label className="label">Address *</label>
                <input
                  required
                  className="input"
                  value={f.address}
                  onChange={(e) => setF({ ...f, address: e.target.value })}
                  placeholder="Area, city"
                />
              </div>
              <div>
                <label className="label">NID / document (number or link)</label>
                <input
                  className="input"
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
                  placeholder="Tell buyers what kinds of items you sell…"
                />
              </div>
              <button disabled={busy} className="btn-primary min-h-[44px] w-full">
                {busy ? 'Submitting…' : 'Submit Application'} <ArrowRight size={16} />
              </button>
            </form>
          ) : (
            <div className="card mx-auto max-w-2xl p-7 text-center sm:p-10">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                <CheckCircle2 size={24} />
              </span>
              <h2 className="mt-4 text-xl font-bold text-slate-900">
                An account is required to apply
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-stone-500">
                Create a new seller account (Seller role preselected) or log in to apply from your
                existing Bechedaw account.
              </p>
              <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                <Link
                  href="/login"
                  className="btn-outline min-h-[44px] sm:!px-6"
                >
                  <LogIn size={16} /> Login
                </Link>
                <Link
                  href="/register?role=seller"
                  className="btn-primary min-h-[44px] sm:!px-6"
                >
                  <UserPlus size={16} /> Register as Seller
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}