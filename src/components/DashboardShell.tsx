'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Bell,
  Heart,
  LayoutDashboard,
  Menu,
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
  X,
} from 'lucide-react';
import {
  clearMeCache,
  consumeRoleOrStatusChange,
  fetchMe,
  patchMeCache,
  type Me,
} from '@/lib/api';
import { useSession } from '@/lib/auth-client';
import { resetRealtimeForAuthChange, useRealtimeSync } from '@/lib/realtime';
import { ErrorBox } from '@/components/ui';
import { EASE_OUT } from '@/components/motion';
import ProfileAvatar, {
  emitProfileUpdated,
  PROFILE_UPDATED_EVENT,
} from '@/components/ProfileAvatar';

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

function hasMeChanged(prev: Me | null, next: Me): boolean {
  if (!prev) return true;
  return (
    prev._id !== next._id ||
    prev.role !== next.role ||
    prev.sellerStatus !== next.sellerStatus ||
    prev.banned !== next.banned ||
    prev.name !== next.name ||
    prev.email !== next.email ||
    prev.image !== next.image ||
    prev.phone !== next.phone ||
    prev.address !== next.address ||
    prev.businessName !== next.businessName ||
    prev.businessDescription !== next.businessDescription
  );
}

export function useMe(): { me: Me | null; loading: boolean; error: string } {
  const { data: session, isPending } = useSession();
  const pathname = usePathname();
  const sessionUser = session?.user as
    | { id?: string; _id?: string; role?: string; sellerStatus?: string }
    | undefined;
  const sessionUserId = sessionUser?.id || sessionUser?._id || null;
  const sessionRole = sessionUser?.role;
  const sessionSellerStatus = sessionUser?.sellerStatus;

  const [me, setMe] = useState<Me | null>(null);
  const [loadedForId, setLoadedForId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const applyFreshMe = useCallback(
    (fresh: Me) => {
      setMe((prev) => (hasMeChanged(prev, fresh) ? fresh : prev));
      if (consumeRoleOrStatusChange(fresh, sessionRole, sessionSellerStatus)) {
        emitProfileUpdated(fresh);
        resetRealtimeForAuthChange();
      }
    },
    [sessionRole, sessionSellerStatus]
  );

  const revalidateSilently = useCallback(
    async (force = false) => {
      if (!sessionUserId) return;
      try {
        const fresh = await fetchMe({ force });
        applyFreshMe(fresh);
      } catch {
        // Keep currently mounted UI intact on transient background failures.
      }
    },
    [sessionUserId, applyFreshMe]
  );

  useEffect(() => {
    // Only show full-page loading before the initial session resolves.
    // Background session revalidation (e.g. on tab focus) keeps existing UI mounted.
    if (isPending && !sessionUserId && !loadedForId) {
      setLoading(true);
      return;
    }

    if (!sessionUserId) {
      if (!isPending) {
        clearMeCache();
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
    if (loadedForId && loadedForId !== sessionUserId) {
      clearMeCache();
    }
    setLoading(true);
    setError('');
    (async () => {
      try {
        const fresh = await fetchMe({ force: Boolean(loadedForId && loadedForId !== sessionUserId) });
        if (active) {
          applyFreshMe(fresh);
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
  }, [sessionUserId, isPending, loadedForId, applyFreshMe]);

  // Silent revalidation on route changes without toggling loading state.
  useEffect(() => {
    if (!sessionUserId || loadedForId !== sessionUserId) return;
    void revalidateSilently();
  }, [pathname, sessionUserId, loadedForId, revalidateSilently]);

  // Silent revalidation when returning to the tab (throttled & deduplicated via fetchMe).
  useEffect(() => {
    if (!sessionUserId || loadedForId !== sessionUserId) return;
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void revalidateSilently();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [sessionUserId, loadedForId, revalidateSilently]);

  useEffect(() => {
    const onProfileUpdated = (ev: Event) => {
      const detail = (ev as CustomEvent<Partial<Me>>).detail;
      if (detail) {
        patchMeCache(detail);
        setMe((prev) => (prev ? { ...prev, ...detail } : prev));
      }
    };
    window.addEventListener(PROFILE_UPDATED_EVENT, onProfileUpdated);
    return () => window.removeEventListener(PROFILE_UPDATED_EVENT, onProfileUpdated);
  }, []);

  // Silently refresh role, sellerStatus, ban state, or profile updates when backend emits an event.
  useRealtimeSync(['user:updated', 'sellerApplication:updated'], () => {
    void revalidateSilently(true);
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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setDrawerOpen(false);
  }, [path]);

  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        drawerTriggerRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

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

  const roleLabel = me.role === 'user' ? 'Buyer' : me.role;

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Mobile & Tablet Dashboard Header Bar with 3-line Hamburger Drawer Trigger */}
      <div className="card mb-5 flex items-center justify-between gap-3 p-3.5 lg:hidden">
        <div className="flex min-w-0 items-center gap-3">
          <button
            ref={drawerTriggerRef}
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-controls="dashboard-sidebar-drawer"
            aria-label="Open dashboard menu"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-white text-slate-700 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
          >
            <Menu size={20} />
          </button>
          <ProfileAvatar
            src={me.image}
            name={me.name}
            className="h-9 w-9 shrink-0 border border-stone-200 text-sm"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">{me.name}</p>
            <p className="truncate text-xs font-medium capitalize text-brand-700">
              {roleLabel} Dashboard
              {me.role === 'seller' && me.sellerStatus ? ` • ${me.sellerStatus}` : ''}
            </p>
          </div>
        </div>
        <Link
          href="/listings"
          className="btn-ghost btn-sm shrink-0 text-xs text-stone-600"
        >
          <ArrowLeft size={14} /> <span className="hidden sm:inline">Marketplace</span>
        </Link>
      </div>

      {/* Mobile & Tablet Responsive Sidebar Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            id="dashboard-sidebar-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Dashboard navigation menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="fixed inset-0 z-[70] bg-slate-950/45 backdrop-blur-sm lg:hidden"
            onClick={() => setDrawerOpen(false)}
          >
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-[290px] flex-col overflow-y-auto border-r border-stone-200 bg-white p-5 pb-8 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-2 border-b border-stone-100 pb-4">
                <div className="flex min-w-0 items-center gap-3">
                  <ProfileAvatar
                    src={me.image}
                    name={me.name}
                    className="h-10 w-10 shrink-0 border border-stone-200 text-sm"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-900">{me.name}</p>
                    <p className="text-xs font-medium capitalize text-brand-700">
                      {roleLabel}
                      {me.role === 'seller' && me.sellerStatus ? ` • ${me.sellerStatus}` : ''}
                    </p>
                    <p className="truncate text-[11px] text-stone-400">{me.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    drawerTriggerRef.current?.focus();
                  }}
                  aria-label="Close dashboard menu"
                  className="rounded-lg p-1.5 text-stone-500 transition-colors hover:bg-stone-100 hover:text-slate-900"
                >
                  <X size={18} />
                </button>
              </div>

              <nav aria-label="Mobile dashboard navigation" className="mt-4 flex-1 space-y-1">
                {links.map(([t, h]) => {
                  const active = path === h;
                  const Icon = iconFor(h);
                  return (
                    <Link
                      key={h}
                      href={h}
                      onClick={() => setDrawerOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      className={`flex min-h-[44px] items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                        active
                          ? 'bg-brand-700 font-semibold text-white shadow-sm'
                          : 'text-slate-700 hover:bg-stone-100 hover:text-brand-800'
                      }`}
                    >
                      <Icon size={17} className="shrink-0" />
                      <span>{t}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-5 border-t border-stone-100 pt-4">
                <Link
                  href="/listings"
                  onClick={() => setDrawerOpen(false)}
                  className="flex min-h-[42px] items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-stone-500 transition-colors hover:bg-stone-100 hover:text-brand-700"
                >
                  <ArrowLeft size={14} /> Back to Marketplace
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
        {/* Desktop Persistent Sticky Sidebar */}
        <aside className="hidden shrink-0 lg:block lg:w-64">
          <div className="card sticky top-24 p-5">
            <div className="flex items-center gap-3">
              <ProfileAvatar
                src={me.image}
                name={me.name}
                className="h-11 w-11 border border-stone-200 text-base"
              />
              <div className="min-w-0">
                <p className="truncate font-bold text-slate-900">{me.name}</p>
                <p className="text-xs font-medium capitalize text-brand-700">
                  {roleLabel}
                  {me.role === 'seller' && me.sellerStatus ? ` • ${me.sellerStatus}` : ''}
                </p>
                <p className="truncate text-[11px] text-stone-400">{me.email}</p>
              </div>
            </div>

            <nav aria-label="Dashboard navigation" className="mt-5 flex flex-col gap-1">
              {links.map(([t, h]) => {
                const active = path === h;
                const Icon = iconFor(h);
                return (
                  <Link
                    key={h}
                    href={h}
                    aria-current={active ? 'page' : undefined}
                    className={`relative flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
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

            <div className="mt-5 border-t border-stone-100 pt-4">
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