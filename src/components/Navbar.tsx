'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, ShoppingBag, Menu, X, Bell } from 'lucide-react';
import { useSession, signOut, clearTokenCache } from '@/lib/auth-client';
import ProfileAvatar, { PROFILE_UPDATED_EVENT } from '@/components/ProfileAvatar';
import { EASE_OUT } from '@/components/motion';
import { apiFetch, type Me } from '@/lib/api';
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
  const [q, setQ] = useState('');
  const r = useRouter();
  const pathname = usePathname();

  const headerRef = useRef<HTMLElement>(null);
  const profileWrapRef = useRef<HTMLDivElement>(null);
  const profileBtnRef = useRef<HTMLButtonElement>(null);
  const mobileBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onProfileUpdated = (ev: Event) => {
      const detail = (ev as CustomEvent<Partial<Me>>).detail;
      if (detail) setProfilePatch(detail);
    };
    window.addEventListener(PROFILE_UPDATED_EVENT, onProfileUpdated);
    return () => window.removeEventListener(PROFILE_UPDATED_EVENT, onProfileUpdated);
  }, []);

  useEffect(() => {
    setProfilePatch(null);
  }, [user?.id, user?._id]);

  const userId = user?.id || user?._id || null;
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

  useRealtimeSync(['notification:created', 'notification:updated'], () => {
    if (userId) void loadUnread();
  });

  // Close menus whenever route changes.
  useEffect(() => {
    setMenu(false);
    setOpen(false);
  }, [pathname]);

  // Outside click and Escape key dismissal.
  useEffect(() => {
    if (!menu && !open) return;

    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (menu && profileWrapRef.current && !profileWrapRef.current.contains(target)) {
        setMenu(false);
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
  }, [menu, open]);

  const displayName = profilePatch?.name ?? user?.name;
  const displayImage = profilePatch && 'image' in profilePatch ? profilePatch.image : user?.image;

  const dash =
    user?.role === 'admin'
      ? '/dashboard/admin'
      : user?.role === 'seller'
        ? '/dashboard/seller'
        : '/dashboard/user';

  const go = (e: React.FormEvent) => {
    e.preventDefault();
    r.push(q ? `/listings?search=${encodeURIComponent(q)}` : '/listings');
    setOpen(false);
  };

  const handleLogout = async () => {
    setMenu(false);
    setOpen(false);
    clearTokenCache();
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
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-3 sm:gap-3 sm:px-4">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-1.5 rounded-lg text-lg font-extrabold text-brand-700 sm:gap-2 sm:text-xl"
        >
          <span className="rounded-xl bg-brand-600 p-1.5 text-white">
            <ShoppingBag size={18} />
          </span>
          Bechedaw<span className="text-amber-500">.</span>
        </Link>

        <form onSubmit={go} className="relative mx-auto hidden max-w-md flex-1 md:flex">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search phones, bikes, furniture…"
            className="input !rounded-full pr-11"
          />
          <button
            className="absolute right-1 top-1 rounded-full p-2 text-brand-700"
            aria-label="Search"
          >
            <Search size={18} />
          </button>
        </form>

        <nav aria-label="Main navigation" className="ml-auto hidden items-center gap-4 text-sm font-medium lg:flex">
          <Link href="/" className="rounded-md transition-colors hover:text-brand-700">Home</Link>
          <Link href="/listings" className="rounded-md transition-colors hover:text-brand-700">Browse</Link>
          <Link href="/categories" className="rounded-md transition-colors hover:text-brand-700">Categories</Link>
          <Link href="/about" className="rounded-md transition-colors hover:text-brand-700">About</Link>
          <Link href="/contact" className="rounded-md transition-colors hover:text-brand-700">Contact</Link>
          <Link href="/become-a-seller" className="rounded-md transition-colors hover:text-brand-700">Sell</Link>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 lg:ml-4">
          {isPending && !user ? (
            <div className="h-9 w-24 animate-pulse rounded-full bg-stone-100" />
          ) : user ? (
            <>
              <Link
                href="/dashboard/notifications"
                className="relative rounded-full p-2 transition-colors hover:bg-stone-100"
                aria-label={
                  unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'
                }
              >
                <Bell size={19} />
                {unreadCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white"
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>
              <div ref={profileWrapRef} className="relative">
                <button
                  ref={profileBtnRef}
                  type="button"
                  onClick={() => setMenu((v) => !v)}
                  aria-expanded={menu}
                  aria-haspopup="menu"
                  aria-label="Profile menu"
                  className="flex items-center gap-2 rounded-full border border-stone-200 py-1 pl-1 pr-2 text-sm font-medium transition-colors hover:bg-stone-50 sm:pr-3"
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
                        {user.role === 'user' ? 'Buyer' : user.role}
                        {user.role === 'seller' ? ` · ${user.sellerStatus || ''}` : ''}
                      </p>
                      <Link
                        role="menuitem"
                        href={dash}
                        onClick={() => setMenu(false)}
                        className="block rounded-lg px-3 py-2 hover:bg-stone-100"
                      >
                        Dashboard
                      </Link>
                      {user.role === 'seller' && (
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
                        href={user.role === 'seller' ? '/dashboard/seller/profile' : '/dashboard/user/profile'}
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
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="btn-ghost !px-2.5 !py-1.5 text-xs sm:!px-4 sm:!py-2 sm:text-sm"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="btn-primary !px-3 !py-1.5 text-xs sm:!px-4 sm:!py-2 sm:text-sm"
              >
                Register
              </Link>
            </>
          )}
          <button
            ref={mobileBtnRef}
            type="button"
            className="rounded-lg p-1.5 transition-colors hover:bg-stone-100 sm:p-2 lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label="Menu"
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-nav"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: EASE_OUT }}
            className="space-y-3 border-t bg-white p-4 lg:hidden"
          >
            <form onSubmit={go} className="flex gap-2">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search listings…"
                className="input"
              />
              <button className="btn-primary shrink-0">Search</button>
            </form>
            <nav aria-label="Mobile navigation" className="space-y-1">
              {[
                ['Home', '/'],
                ['Browse', '/listings'],
                ['Categories', '/categories'],
                ['About', '/about'],
                ['Contact', '/contact'],
                ['Become a Seller', '/become-a-seller'],
              ].map(([t, h]) => (
                <Link
                  key={h}
                  href={h}
                  onClick={() => setOpen(false)}
                  className="block rounded-lg px-2 py-1.5 font-medium hover:bg-stone-100"
                >
                  {t}
                </Link>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}