'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  ShoppingBag,
  Menu,
  X,
  Bell,
  ChevronRight,
  User,
  LogIn,
  UserPlus,
} from 'lucide-react';
import { useSession, signOut, clearTokenCache } from '@/lib/auth-client';
import ProfileAvatar, {
  emitProfileUpdated,
  PROFILE_UPDATED_EVENT,
} from '@/components/ProfileAvatar';
import { EASE_OUT } from '@/components/motion';
import {
  apiFetch,
  clearMeCache,
  consumeRoleOrStatusChange,
  fetchMe,
  patchMeCache,
  type Me,
} from '@/lib/api';
import { resetRealtimeForAuthChange, useRealtimeSync } from '@/lib/realtime';

export default function Navbar() {
  const { data: session, isPending } = useSession();
  const user = session?.user as
    | { _id?: string; id?: string; name?: string; image?: string; role?: string; sellerStatus?: string }
    | undefined;
  const [profilePatch, setProfilePatch] = useState<Partial<Me> | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [q, setQ] = useState('');
  const r = useRouter();
  const pathname = usePathname();

  const headerRef = useRef<HTMLElement>(null);
  const profileWrapRef = useRef<HTMLDivElement>(null);
  const profileBtnRef = useRef<HTMLButtonElement>(null);
  const mobileBtnRef = useRef<HTMLButtonElement>(null);
  const mobileSearchBtnRef = useRef<HTMLButtonElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onProfileUpdated = (ev: Event) => {
      const detail = (ev as CustomEvent<Partial<Me>>).detail;
      if (detail) {
        patchMeCache(detail);
        setProfilePatch((prev) => (prev ? { ...prev, ...detail } : detail));
      }
    };
    window.addEventListener(PROFILE_UPDATED_EVENT, onProfileUpdated);
    return () => window.removeEventListener(PROFILE_UPDATED_EVENT, onProfileUpdated);
  }, []);

  const userId = user?.id || user?._id || null;
  const userRole = user?.role;
  const userSellerStatus = user?.sellerStatus;

  useEffect(() => {
    setProfilePatch(null);
    if (!userId) clearMeCache();
  }, [userId]);

  const syncProfile = useCallback(
    async (force = false) => {
      if (!userId) return;
      try {
        const fresh = await fetchMe({ force });
        setProfilePatch((prev) => {
          if (
            prev &&
            prev.role === fresh.role &&
            prev.sellerStatus === fresh.sellerStatus &&
            prev.name === fresh.name &&
            prev.image === fresh.image
          ) {
            return prev;
          }
          return {
            ...(prev || {}),
            name: fresh.name,
            image: fresh.image,
            role: fresh.role,
            sellerStatus: fresh.sellerStatus,
          };
        });
        if (consumeRoleOrStatusChange(fresh, userRole, userSellerStatus)) {
          emitProfileUpdated(fresh);
          resetRealtimeForAuthChange();
        }
      } catch {
        // Keep current header UI stable on transient background fetch failures.
      }
    },
    [userId, userRole, userSellerStatus]
  );

  // Sync authoritative role/sellerStatus on authenticated mount and throttled tab return.
  useEffect(() => {
    if (!userId) return;
    void syncProfile();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void syncProfile();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [userId, syncProfile]);

  const loadUnread = useCallback(async () => {
    if (!userId) {
      setUnreadCount(0);
      return;
    }
    try {
      const j = await apiFetch('/notifications');
      const list = Array.isArray(j.data) ? j.data : [];
      setUnreadCount(list.filter((n: { read?: boolean }) => !n.read).length);
    } catch {}
  }, [userId]);

  useEffect(() => {
    void loadUnread();
  }, [loadUnread]);

  useRealtimeSync(
    ['notification:created', 'notification:updated', 'user:updated', 'sellerApplication:updated'],
    (ev) => {
      if (!userId) return;
      if (ev.type === 'user:updated' || ev.type === 'sellerApplication:updated') {
        void syncProfile(true);
      } else {
        void loadUnread();
      }
    }
  );

  // Close menus/search whenever route changes.
  useEffect(() => {
    setMenu(false);
    setOpen(false);
    setMobileSearchOpen(false);
  }, [pathname]);

  // Lock background scroll while the mobile navigation drawer is open.
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  // Focus mobile search input when toggled open.
  useEffect(() => {
    if (mobileSearchOpen) {
      mobileSearchInputRef.current?.focus();
    }
  }, [mobileSearchOpen]);

  // Outside click and Escape key dismissal.
  useEffect(() => {
    if (!menu && !open && !mobileSearchOpen) return;

    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (menu && profileWrapRef.current && !profileWrapRef.current.contains(target)) {
        setMenu(false);
      }
      if (mobileSearchOpen && headerRef.current && !headerRef.current.contains(target)) {
        setMobileSearchOpen(false);
      }
      if (open && headerRef.current && !headerRef.current.contains(target)) {
        setOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (menu) {
          setMenu(false);
          profileBtnRef.current?.focus();
        }
        if (mobileSearchOpen) {
          setMobileSearchOpen(false);
          mobileSearchBtnRef.current?.focus();
        }
        if (open) {
          setOpen(false);
          mobileBtnRef.current?.focus();
        }
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menu, open, mobileSearchOpen]);

  const displayName = profilePatch?.name ?? user?.name;
  const displayImage = profilePatch && 'image' in profilePatch ? profilePatch.image : user?.image;
  const displayRole = profilePatch?.role ?? user?.role;
  const displaySellerStatus = profilePatch?.sellerStatus ?? user?.sellerStatus;

  const dash =
    displayRole === 'admin'
      ? '/dashboard/admin'
      : displayRole === 'seller'
        ? '/dashboard/seller'
        : '/dashboard/user';

  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = q.trim();
    r.push(trimmed ? `/listings?search=${encodeURIComponent(trimmed)}` : '/listings');
    setOpen(false);
    setMobileSearchOpen(false);
  };

  const handleLogout = async () => {
    setMenu(false);
    setOpen(false);
    clearTokenCache();
    clearMeCache();
    setUnreadCount(0);
    resetRealtimeForAuthChange();
    try {
      await signOut();
    } finally {
      r.push('/');
      r.refresh();
    }
  };

  return (
    <header ref={headerRef} className="sticky top-0 z-50 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-1.5 px-2.5 sm:gap-3 sm:px-4">
        {/* 1. Far-left Hamburger Menu (Mobile & Tablet < lg) */}
        <button
          ref={mobileBtnRef}
          type="button"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-700 transition-colors hover:bg-stone-100 hover:text-slate-900 lg:hidden"
          onClick={() => {
            setMobileSearchOpen(false);
            setMenu(false);
            setOpen((v) => !v);
          }}
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>

        {/* 2. Logo + Flexible Space */}
        <Link
          href="/"
          className="mr-auto flex shrink-0 items-center gap-1.5 rounded-lg text-[17px] font-extrabold tracking-tight text-brand-700 sm:gap-2 sm:text-xl lg:mr-0"
        >
          <span className="rounded-xl bg-brand-600 p-1.5 text-white">
            <ShoppingBag size={17} />
          </span>
          <span>
            Bechedaw<span className="text-amber-500">.</span>
          </span>
        </Link>

        {/* Inline Search Bar (Tablet md+ and Desktop — positioned left of Notification) */}
        <form onSubmit={go} className="relative mx-auto hidden max-w-md flex-1 md:flex">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search phones, bikes, furniture…"
            aria-label="Search marketplace listings"
            className="input !rounded-full pr-11"
          />
          <button
            type="submit"
            className="absolute right-1 top-1 rounded-full p-2 text-brand-700 transition-colors hover:bg-brand-50"
            aria-label="Search"
          >
            <Search size={18} />
          </button>
        </form>

        {/* Desktop Primary Navigation (preserved on lg+) */}
        <nav aria-label="Main navigation" className="ml-auto hidden items-center gap-4 text-sm font-medium lg:flex">
          <Link href="/" className="rounded-md transition-colors hover:text-brand-700">Home</Link>
          <Link href="/listings" className="rounded-md transition-colors hover:text-brand-700">Browse</Link>
          <Link href="/categories" className="rounded-md transition-colors hover:text-brand-700">Categories</Link>
          <Link href="/about" className="rounded-md transition-colors hover:text-brand-700">About</Link>
          <Link href="/contact" className="rounded-md transition-colors hover:text-brand-700">Contact</Link>
          <Link href="/become-a-seller" className="rounded-md transition-colors hover:text-brand-700">Sell</Link>
        </nav>

        {/* 3–5. Right Utility Cluster: [Search] [Notification] [Account/Profile] */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2 lg:ml-4">
          {/* 3. Search Trigger on Mobile (< md) positioned immediately left of Notification */}
          <button
            ref={mobileSearchBtnRef}
            type="button"
            onClick={() => {
              setOpen(false);
              setMenu(false);
              setMobileSearchOpen((v) => !v);
            }}
            aria-expanded={mobileSearchOpen}
            aria-controls="mobile-header-search"
            aria-label={mobileSearchOpen ? 'Close search' : 'Search listings'}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors md:hidden ${
              mobileSearchOpen
                ? 'bg-brand-50 text-brand-700'
                : 'text-slate-700 hover:bg-stone-100 hover:text-slate-900'
            }`}
          >
            {mobileSearchOpen ? <X size={19} /> : <Search size={19} />}
          </button>

          {/* 4. Notification Control (always in mobile header order; desktop shows when signed in) */}
          <Link
            href={user ? '/dashboard/notifications' : '/login'}
            className={`relative inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-stone-100 hover:text-slate-900 ${
              !user ? 'lg:hidden' : ''
            }`}
            aria-label={
              user
                ? unreadCount > 0
                  ? `Notifications (${unreadCount} unread)`
                  : 'Notifications'
                : 'Notifications (sign in required)'
            }
          >
            <Bell size={19} />
            {user && unreadCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white"
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Link>

          {/* 5. Far-Right Account / Profile Control */}
          {isPending && !user ? (
            <div className="h-9 w-9 animate-pulse rounded-full bg-stone-100 sm:w-24" />
          ) : user ? (
            <div ref={profileWrapRef} className="relative">
              <button
                ref={profileBtnRef}
                type="button"
                onClick={() => {
                  setMobileSearchOpen(false);
                  const opening = !menu;
                  setMenu(opening);
                  if (opening) void syncProfile();
                }}
                aria-expanded={menu}
                aria-haspopup="menu"
                aria-label="Profile menu"
                className="flex h-10 items-center gap-2 rounded-full border border-stone-200 p-1 text-sm font-medium transition-colors hover:bg-stone-50 sm:pr-3"
              >
                <ProfileAvatar
                  src={displayImage}
                  name={displayName}
                  className="h-8 w-8 text-sm"
                />
                <span className="hidden max-w-[110px] truncate sm:inline">{displayName}</span>
              </button>
              <AnimatePresence>
                {menu && (
                  <motion.div
                    role="menu"
                    aria-label="Account menu"
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.14, ease: EASE_OUT }}
                    className="card absolute right-0 top-full z-50 mt-2 w-52 p-2 text-sm shadow-lg"
                  >
                    <p className="px-3 py-1.5 text-xs capitalize text-stone-400">
                      {displayRole === 'user' ? 'Buyer' : displayRole}
                      {displayRole === 'seller' ? ` · ${displaySellerStatus || ''}` : ''}
                    </p>
                    <Link
                      role="menuitem"
                      href={dash}
                      onClick={() => setMenu(false)}
                      className="block rounded-lg px-3 py-2 hover:bg-stone-100"
                    >
                      Dashboard
                    </Link>
                    {displayRole === 'seller' && (
                      <Link
                        role="menuitem"
                        href="/dashboard/seller/listings"
                        onClick={() => setMenu(false)}
                        className="block rounded-lg px-3 py-2 hover:bg-stone-100"
                      >
                        My Listings
                      </Link>
                    )}
                    <Link
                      role="menuitem"
                      href="/dashboard/user/orders"
                      onClick={() => setMenu(false)}
                      className="block rounded-lg px-3 py-2 hover:bg-stone-100"
                    >
                      My Orders
                    </Link>
                    <Link
                      role="menuitem"
                      href={displayRole === 'seller' ? '/dashboard/seller/profile' : '/dashboard/user/profile'}
                      onClick={() => setMenu(false)}
                      className="block rounded-lg px-3 py-2 hover:bg-stone-100"
                    >
                      Profile
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="block w-full rounded-lg px-3 py-2 text-left text-red-600 hover:bg-red-50"
                    >
                      Logout
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div ref={profileWrapRef} className="relative flex items-center gap-1.5">
              {/* Compact Far-Right Account Button on Mobile (< sm) */}
              <button
                ref={profileBtnRef}
                type="button"
                onClick={() => {
                  setMobileSearchOpen(false);
                  setMenu((v) => !v);
                }}
                aria-expanded={menu}
                aria-haspopup="menu"
                aria-label="Account menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white text-slate-700 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800 sm:hidden"
              >
                <User size={18} />
              </button>

              {/* Standard Login & Register Actions on Tablet/Desktop (sm+) */}
              <div className="hidden items-center gap-1.5 sm:flex">
                <Link
                  href="/login"
                  className="btn-ghost !px-3.5 !py-2 text-sm"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="btn-primary !px-4 !py-2 text-sm"
                >
                  Register
                </Link>
              </div>

              <AnimatePresence>
                {menu && (
                  <motion.div
                    role="menu"
                    aria-label="Guest account menu"
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.14, ease: EASE_OUT }}
                    className="card absolute right-0 top-full z-50 mt-2 w-48 p-2 text-sm shadow-lg sm:hidden"
                  >
                    <Link
                      role="menuitem"
                      href="/login"
                      onClick={() => setMenu(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2.5 font-medium text-slate-800 hover:bg-stone-100"
                    >
                      <LogIn size={15} className="text-brand-700" /> Login
                    </Link>
                    <Link
                      role="menuitem"
                      href="/register"
                      onClick={() => setMenu(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2.5 font-semibold text-brand-700 hover:bg-brand-50"
                    >
                      <UserPlus size={15} /> Create Account
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      {/* Expandable Mobile Search Bar (< md) */}
      <AnimatePresence>
        {mobileSearchOpen && (
          <motion.div
            id="mobile-header-search"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: EASE_OUT }}
            className="border-t border-stone-200 bg-white px-3 py-2.5 shadow-sm md:hidden"
          >
            <form onSubmit={go} className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
                />
                <input
                  ref={mobileSearchInputRef}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search phones, bikes, furniture…"
                  aria-label="Search marketplace listings"
                  className="input min-h-[42px] !rounded-full !pl-9 !pr-3"
                />
              </div>
              <button type="submit" className="btn-primary min-h-[42px] shrink-0 !px-4">
                Search
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Single Mobile & Tablet Slide-Over Navigation Drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="fixed inset-0 top-16 z-50 bg-slate-950/40 backdrop-blur-sm lg:hidden"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-[calc(100dvh-4rem)] w-full max-w-[300px] flex-col overflow-y-auto border-r border-stone-200 bg-white p-4 pb-8 shadow-2xl"
            >
              <div className="mb-3 flex items-center justify-between border-b border-stone-100 pb-3">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Explore Bechedaw
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    mobileBtnRef.current?.focus();
                  }}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-1.5 text-stone-500 transition-colors hover:bg-stone-100 hover:text-slate-900"
                >
                  <X size={18} />
                </button>
              </div>

              <nav aria-label="Mobile navigation" className="space-y-1">
                {[
                  { label: 'Home', href: '/' },
                  { label: 'Browse Listings', href: '/listings' },
                  { label: 'Categories', href: '/categories' },
                  { label: 'Become a Seller', href: '/become-a-seller' },
                  { label: 'About Us', href: '/about' },
                  { label: 'Contact', href: '/contact' },
                  { label: 'Terms & Privacy', href: '/terms' },
                ].map(({ label, href }) => {
                  const active = pathname === href;
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      className={`flex min-h-[44px] items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                        active
                          ? 'bg-brand-50 font-semibold text-brand-800'
                          : 'text-slate-700 hover:bg-stone-100 hover:text-slate-900'
                      }`}
                    >
                      <span>{label}</span>
                      <ChevronRight
                        size={15}
                        className={active ? 'text-brand-700' : 'text-stone-400'}
                      />
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-auto border-t border-stone-100 pt-4">
                {user ? (
                  <div className="space-y-1.5">
                    <Link
                      href={dash}
                      onClick={() => setOpen(false)}
                      className="btn-primary min-h-[44px] w-full"
                    >
                      Open Dashboard
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="btn-ghost min-h-[42px] w-full !text-red-600 hover:!bg-red-50"
                    >
                      Logout
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/login"
                      onClick={() => setOpen(false)}
                      className="btn-outline min-h-[42px]"
                    >
                      Login
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setOpen(false)}
                      className="btn-primary min-h-[42px]"
                    >
                      Register
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
