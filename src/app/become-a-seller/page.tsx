'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/auth-client';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/toast';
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
        <div className="mt-12 rounded-3xl border border-stone-200 bg-white p-6 sm:p-8">
          <h2 className="text-center text-xl font-bold text-slate-900 sm:text-2xl">
            How selling works
          </h2>
          <div className="mt-7 grid gap-6 md:grid-cols-3">
            {STEPS.map(({ step, icon: Icon, title, desc }) => (
              <div key={step} className="flex items-start gap-3.5 md:flex-col md:items-center md:text-center">
                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
                  <Icon size={22} />
                  <span className="absolute -right-1.5 -top-1.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-stone-950">
                    {step}
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{title}</h3>
                  <p className="mt-1 text-sm text-stone-500">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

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