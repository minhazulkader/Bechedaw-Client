'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Bell,
  Heart,
  LayoutDashboard,
  Package,
  PlusCircle,
  Receipt,
  ShieldAlert,
  ShoppingBag,
  Star,
  Store,
  Tags,
  User,
  Users,
} from 'lucide-react';
import { apiFetch, type Me } from '@/lib/api';
import { useSession } from '@/lib/auth-client';
import { useRealtimeSync } from '@/lib/realtime';
import { ErrorBox } from '@/components/ui';
import { EASE_OUT } from '@/components/motion';
import ProfileAvatar, { PROFILE_UPDATED_EVENT } from '@/components/ProfileAvatar';

function iconFor(href: string) {
  if (href.endsWith('/notifications')) return Bell;
  if (href.endsWith('/wishlist')) return Heart;
  if (href.endsWith('/reviews')) return Star;
  if (href.endsWith('/profile')) return User;
  if (href.endsWith('/become-seller') || href.endsWith('/sellers')) return Store;
  if (href.endsWith('/listings/new')) return PlusCircle;
  if (href.includes('/listings')) return Package;
  if (href.endsWith('/categories')) return Tags;
  if (href.endsWith('/transactions')) return Receipt;
  if (href.endsWith('/users')) return Users;
  if (href.endsWith('/sales') || href.endsWith('/orders') || href.endsWith('/purchases'))
    return ShoppingBag;
  return LayoutDashboard;
}

export function useMe(): { me: Me | null; loading: boolean; error: string } {
  const { data: session, isPending } = useSession();
  const sessionUser = session?.user as { id?: string; _id?: string } | undefined;
  const sessionUserId = sessionUser?.id || sessionUser?._id || null;

  const [me, setMe] = useState<Me | null>(null);
  const [loadedForId, setLoadedForId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // Only show full-page loading before the initial session resolves.
    // Background session revalidation (e.g. on tab focus) keeps existing UI mounted.
    if (isPending && !sessionUserId && !loadedForId) {
      setLoading(true);
      return;
    }

    if (!sessionUserId) {
      if (!isPending) {
        setMe(null);
        setLoadedForId(null);
        setError('');
        setLoading(false);
      }
      return;
    }

    // Same authenticated user after a background session refetch — do not reset or flicker.
    if (loadedForId === sessionUserId) {
      setLoading(false);
      return;
    }

    let active = true;
    // Only enter loading state when switching accounts or on first load.
    setLoading(true);
    setError('');
    (async () => {
      try {
        const j = await apiFetch('/users/me');
        if (active) {
          setMe(j.data);
          setLoadedForId(sessionUserId);
        }
      } catch (e) {
        if (active) {
          setMe(null);
          setLoadedForId(null);
          setError((e as Error).message);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [sessionUserId, isPending, loadedForId]);

  useEffect(() => {
    const onProfileUpdated = (ev: Event) => {
      const detail = (ev as CustomEvent<Partial<Me>>).detail;
      if (detail) {
        setMe((prev) => (prev ? { ...prev, ...detail } : prev));
      }
    };
    window.addEventListener(PROFILE_UPDATED_EVENT, onProfileUpdated);
    return () => window.removeEventListener(PROFILE_UPDATED_EVENT, onProfileUpdated);
  }, []);

  // Silently refresh role, sellerStatus, ban state, or profile updates when backend emits an event.
  useRealtimeSync(['user:updated', 'sellerApplication:updated'], () => {
    if (!sessionUserId) return;
    apiFetch('/users/me')
      .then((j) => {
        if (j?.data) setMe(j.data);
      })
      .catch(() => {});
  });

  return { me, loading, error };
}

export default function Shell({
  title,
  description,
  actions,
  links,
  children,
  guard,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  links: [string, string][];
  children: React.ReactNode;
  guard: (m: Me) => boolean;
}) {
  const { me, loading, error } = useMe();
  const r = useRouter();
  const path = usePathname();

  useEffect(() => {
    if (!loading && !me) r.replace('/login');
  }, [loading, me, r]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row">
          <div className="card h-44 animate-pulse bg-stone-100 lg:h-96 lg:w-64" />
          <div className="flex-1 space-y-4">
            <div className="h-8 w-48 animate-pulse rounded-lg bg-stone-200" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="card h-24 animate-pulse bg-stone-100" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="p-10 text-center">
        <Link href="/login" className="btn-primary">
          Login to continue
        </Link>
      </div>
    );
  }

  if (!guard(me)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE_OUT }}
          className="card p-8 text-center"
        >
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <ShieldAlert size={28} />
          </span>
          <h1 className="mt-4 text-xl font-bold text-slate-900">Unauthorized Access</h1>
          <p className="mt-2 text-sm text-stone-500">
            This area is restricted. Your role: <b className="capitalize">{me.role}</b>
            {me.role === 'seller' && (
              <>
                {' '}
                • Seller status: <b className="capitalize">{me.sellerStatus}</b>
              </>
            )}
            .
          </p>
          {me.role === 'seller' && me.sellerStatus === 'pending' && (
            <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              Your seller application is pending admin approval.
            </p>
          )}
          {me.role === 'seller' && me.sellerStatus === 'rejected' && (
            <p className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              Your seller application was rejected. See status in Become a Seller.
            </p>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/dashboard/user" className="btn-primary">
              My Dashboard
            </Link>
            <Link href="/unauthorized" className="btn-ghost">
              Learn more
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
        <aside className="shrink-0 lg:w-64">
          <div className="card p-4 sm:p-5 lg:sticky lg:top-24">
            <div className="flex items-center gap-3">
              <ProfileAvatar
                src={me.image}
                name={me.name}
                className="h-11 w-11 border border-stone-200 text-base"
              />
              <div className="min-w-0">
                <p className="truncate font-bold text-slate-900">{me.name}</p>
                <p className="text-xs font-medium capitalize text-brand-700">
                  {me.role === 'user' ? 'Buyer' : me.role}
                  {me.role === 'seller' && me.sellerStatus ? ` • ${me.sellerStatus}` : ''}
                </p>
                <p className="truncate text-[11px] text-stone-400">{me.email}</p>
              </div>
            </div>

            <nav
              aria-label="Dashboard navigation"
              className="mt-4 flex gap-1.5 overflow-x-auto pb-1 lg:mt-5 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0"
            >
              {links.map(([t, h]) => {
                const active = path === h;
                const Icon = iconFor(h);
                return (
                  <Link
                    key={h}
                    href={h}
                    aria-current={active ? 'page' : undefined}
                    className={`relative flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                      active ? 'text-white' : 'text-slate-700 hover:bg-stone-100 hover:text-brand-800'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="dash-active-nav"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="absolute inset-0 -z-0 rounded-xl bg-brand-700 shadow-sm"
                      />
                    )}
                    <Icon size={16} className="relative z-10 shrink-0" />
                    <span className="relative z-10">{t}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="mt-5 hidden border-t border-stone-100 pt-4 lg:block">
              <Link
                href="/listings"
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-stone-500 transition-colors hover:bg-stone-100 hover:text-brand-700"
              >
                <ArrowLeft size={14} /> Back to Marketplace
              </Link>
            </div>
          </div>
        </aside>

        <motion.div
          key={path}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: EASE_OUT }}
          className="min-w-0 flex-1"
        >
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-stone-200/80 pb-4">
            <div className="min-w-0">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[1.75rem]">
                {title}
              </h1>
              {description && <p className="mt-1 text-sm text-stone-500">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>
          {error && (
            <div className="mb-4">
              <ErrorBox msg={error} />
            </div>
          )}
          {children}
        </motion.div>
      </div>
    </div>
  );
}

export const userLinks: [string, string][] = [
  ['Overview', '/dashboard/user'],
  ['My Orders', '/dashboard/user/orders'],
  ['My Reviews', '/dashboard/user/reviews'],
  ['Wishlist', '/dashboard/user/wishlist'],
  ['Become a Seller', '/dashboard/user/become-seller'],
  ['Profile', '/dashboard/user/profile'],
  ['Notifications', '/dashboard/notifications'],
];
export const sellerLinks: [string, string][] = [
  ['Overview', '/dashboard/seller'],
  ['My Listings', '/dashboard/seller/listings'],
  ['Create Listing', '/dashboard/seller/listings/new'],
  ['Sales', '/dashboard/seller/sales'],
  ['Purchases', '/dashboard/seller/purchases'],
  ['Profile', '/dashboard/seller/profile'],
  ['Notifications', '/dashboard/notifications'],
];
export const adminLinks: [string, string][] = [
  ['Overview', '/dashboard/admin'],
  ['Manage Users', '/dashboard/admin/users'],
  ['Manage Sellers', '/dashboard/admin/sellers'],
  ['Manage Listings', '/dashboard/admin/listings'],
  ['Categories', '/dashboard/admin/categories'],
  ['Orders', '/dashboard/admin/orders'],
  ['Transactions', '/dashboard/admin/transactions'],
  ['Reviews', '/dashboard/admin/reviews'],
  ['Notifications', '/dashboard/notifications'],
];