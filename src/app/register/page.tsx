'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Check, ShoppingBag, Store } from 'lucide-react';
import { signUp, clearTokenCache } from '@/lib/auth-client';
import { useToast } from '@/components/toast';
import GoogleButton from '@/components/GoogleButton';

function RegisterForm() {
  const r = useRouter();
  const sp = useSearchParams();
  const toast = useToast();

  // Only accept 'seller' from query param; anything else (e.g. 'admin') safely defaults to 'user'.
  const initialRole: 'user' | 'seller' = sp.get('role') === 'seller' ? 'seller' : 'user';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [role, setRole] = useState<'user' | 'seller'>(initialRole);
  const [biz, setBiz] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (sp.get('role') === 'seller') {
      setRole('seller');
    }
  }, [sp]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 6 || !/[A-Z]/.test(pw) || !/[a-z]/.test(pw)) {
      toast(
        'Password must be at least 6 characters with one uppercase and one lowercase letter',
        false
      );
      return;
    }
    setBusy(true);
    clearTokenCache();
    const { error } = await signUp.email({
      name,
      email,
      password: pw,
      role,
      sellerStatus: role === 'seller' ? 'pending' : 'none',
      businessName: role === 'seller' ? biz : '',
    } as never);
    setBusy(false);
    if (error) {
      toast(error.message || 'Registration failed', false);
      return;
    }
    toast(
      role === 'seller'
        ? 'Seller account created — application pending approval.'
        : 'Account created!'
    );
    r.push(role === 'seller' ? '/dashboard/seller' : '/dashboard/user');
    r.refresh();
  }

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-14">
      <div className="card p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">Create your account</h1>
        <p className="mt-1 text-sm text-stone-500">
          Join Bechedaw as a buyer or a seller. You can add a profile photo after signing in.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="register-name" className="label">
              Full name
            </label>
            <input
              id="register-name"
              required
              autoComplete="name"
              placeholder="Enter your full name"
              className="input min-h-[44px] placeholder:text-stone-500"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="register-email" className="label">
              Email
            </label>
            <input
              id="register-email"
              required
              type="email"
              autoComplete="email"
              placeholder="Enter your email address"
              className="input min-h-[44px] placeholder:text-stone-500"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="register-password" className="label">
              Password
            </label>
            <input
              id="register-password"
              required
              type="password"
              autoComplete="new-password"
              placeholder="Create a password"
              aria-describedby="register-password-hint"
              className="input min-h-[44px] placeholder:text-stone-500"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
            />
            <p id="register-password-hint" className="mt-1 text-xs text-stone-400">
              Minimum 6 characters, one uppercase and one lowercase letter.
            </p>
          </div>

          <div>
            <label className="label">Account type</label>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: 'user', label: 'Buyer', Icon: ShoppingBag, sub: 'Shop & review' },
                  { id: 'seller', label: 'Seller', Icon: Store, sub: 'List & sell' },
                ] as const
              ).map(({ id, label, Icon, sub }) => {
                const selected = role === id;
                return (
                  <button
                    type="button"
                    key={id}
                    aria-pressed={selected}
                    onClick={() => setRole(id)}
                    className={`relative flex min-h-[68px] flex-col items-start justify-center rounded-xl border-2 px-3.5 py-2.5 text-left transition focus:outline-none focus:ring-2 focus:ring-emerald-200 ${
                      selected
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                        : 'border-stone-200 bg-white text-slate-700 hover:border-stone-300'
                    }`}
                  >
                    {selected && (
                      <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white">
                        <Check size={12} strokeWidth={3} />
                      </span>
                    )}
                    <span className="flex items-center gap-1.5 text-sm font-semibold">
                      <Icon size={15} className={selected ? 'text-emerald-700' : 'text-stone-400'} />
                      {label}
                    </span>
                    <span className="mt-0.5 text-[11px] text-stone-500">{sub}</span>
                  </button>
                );
              })}
            </div>

            {role === 'seller' && (
              <p className="mt-2.5 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800">
                Seller accounts start as <b>pending</b>. An admin must approve your account before
                you can publish listings.
              </p>
            )}
          </div>

          {role === 'seller' && (
            <div>
              <label htmlFor="register-business-name" className="label">
                Business name (optional)
              </label>
              <input
                id="register-business-name"
                className="input min-h-[44px] placeholder:text-stone-500"
                value={biz}
                onChange={(e) => setBiz(e.target.value)}
                placeholder="Your shop or brand name"
              />
            </div>
          )}

          <button disabled={busy} className="btn-primary min-h-[44px] w-full">
            {busy ? 'Creating…' : role === 'seller' ? 'Create Seller Account' : 'Register'}
          </button>
        </form>

        <div className="my-4 flex items-center gap-3 text-xs text-stone-400">
          <span className="h-px flex-1 bg-stone-200" />
          or
          <span className="h-px flex-1 bg-stone-200" />
        </div>
        <GoogleButton />
        <p className="mt-2 text-center text-xs text-stone-400">
          Google creates a Buyer account. Want to sell? Apply anytime from{' '}
          <Link href="/become-a-seller" className="font-medium text-emerald-700 hover:underline">
            Become a Seller
          </Link>{' '}
          after signing in.
        </p>
        <p className="mt-5 text-center text-sm text-stone-500">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-emerald-700 hover:underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function Register() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-stone-400">Loading…</div>}>
      <RegisterForm />
    </Suspense>
  );
}