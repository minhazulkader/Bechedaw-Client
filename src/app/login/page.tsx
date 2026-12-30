'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn, authClient, clearTokenCache } from '@/lib/auth-client';
import { useToast } from '@/components/toast';
import GoogleButton from '@/components/GoogleButton';

export default function Login() {
  const r = useRouter();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    clearTokenCache();
    const { error } = await signIn.email({ email, password: pw });
    if (error) {
      setBusy(false);
      toast(error.message || 'Login failed', false);
      return;
    }
    toast('Welcome back!');
    const { data } = await authClient.getSession().catch(() => ({ data: null }));
    const role = (data?.user as never as { role?: string } | undefined)?.role;
    setBusy(false);
    r.push(
      role === 'admin'
        ? '/dashboard/admin'
        : role === 'seller'
          ? '/dashboard/seller'
          : '/dashboard/user'
    );
    r.refresh();
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="card p-7">
        <h1 className="text-2xl font-bold">Welcome back</h1>
        <p className="mt-1 text-sm text-stone-500">Login to your Bechedaw account.</p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="label">
              Email
            </label>
            <input
              id="login-email"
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
            <label htmlFor="login-password" className="label">
              Password
            </label>
            <input
              id="login-password"
              required
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              className="input min-h-[44px] placeholder:text-stone-500"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
            />
          </div>
          <button disabled={busy} className="btn-primary min-h-[44px] w-full">
            {busy ? 'Logging in…' : 'Login'}
          </button>
        </form>

        <div className="my-4 flex items-center gap-3 text-xs text-stone-400">
          <span className="h-px flex-1 bg-stone-200" />
          or
          <span className="h-px flex-1 bg-stone-200" />
        </div>
        <GoogleButton />
        <p className="mt-5 text-center text-sm text-stone-500">
          New to Bechedaw?{' '}
          <Link href="/register" className="font-semibold text-emerald-700 hover:underline">
            Create account
          </Link>
        </p>
      </div>
    </div>
  );
}
