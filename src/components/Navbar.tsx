'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Search, ShoppingBag, Menu, X, Bell } from 'lucide-react';
import { useSession, signOut, clearTokenCache } from '@/lib/auth-client';

export default function Navbar() {
  const { data: session, isPending } = useSession();
  const user = session?.user as
    | { _id?: string; name?: string; image?: string; role?: string; sellerStatus?: string }
    | undefined;
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState('');
  const r = useRouter();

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
    try {
      await signOut();
    } finally {
      r.push('/');
      r.refresh();
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 sm:gap-3 px-3 sm:px-4">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-1.5 sm:gap-2 text-lg sm:text-xl font-extrabold text-emerald-700"
        >
          <span className="rounded-xl bg-emerald-600 p-1.5 text-white">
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
            className="absolute right-1 top-1 p-2 text-emerald-700"
            aria-label="Search"
          >
            <Search size={18} />
          </button>
        </form>

        <nav className="ml-auto hidden items-center gap-4 text-sm font-medium lg:flex">
          <Link href="/" className="hover:text-emerald-700">Home</Link>
          <Link href="/listings" className="hover:text-emerald-700">Browse</Link>
          <Link href="/categories" className="hover:text-emerald-700">Categories</Link>
          <Link href="/about" className="hover:text-emerald-700">About</Link>
          <Link href="/contact" className="hover:text-emerald-700">Contact</Link>
          <Link href="/become-a-seller" className="hover:text-emerald-700">Sell</Link>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 lg:ml-4">
          {isPending ? (
            <div className="h-9 w-24 animate-pulse rounded-full bg-stone-100" />
          ) : user ? (
            <>
              <Link
                href="/dashboard/notifications"
                className="rounded-full p-2 hover:bg-stone-100"
                aria-label="Notifications"
              >
                <Bell size={19} />
              </Link>
              <div className="relative">
                <button
                  onClick={() => setMenu(!menu)}
                  className="flex items-center gap-2 rounded-full border border-stone-200 py-1 pl-1 pr-2 sm:pr-3 text-sm font-medium hover:bg-stone-50"
                  aria-label="Profile menu"
                >
                  {user.image ? (
                    <img src={user.image} alt="" className="h-8 w-8 rounded-full object-cover" />
                  ) : (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 font-bold text-white">
                      {(user.name || '?').charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="hidden max-w-[110px] truncate sm:inline">{user.name}</span>
                </button>
                {menu && (
                  <div className="card absolute right-0 top-full z-50 mt-2 w-52 p-2 text-sm shadow-lg">
                    <p className="px-3 py-1.5 text-xs capitalize text-stone-400">
                      {user.role === 'user' ? 'Buyer' : user.role}
                      {user.role === 'seller' ? ` · ${user.sellerStatus || ''}` : ''}
                    </p>
                    <Link
                      href={dash}
                      onClick={() => setMenu(false)}
                      className="block rounded-lg px-3 py-2 hover:bg-stone-100"
                    >
                      Dashboard
                    </Link>
                    {user.role === 'seller' && (
                      <Link
                        href="/dashboard/seller/listings"
                        onClick={() => setMenu(false)}
                        className="block rounded-lg px-3 py-2 hover:bg-stone-100"
                      >
                        My Listings
                      </Link>
                    )}
                    <Link
                      href="/dashboard/user/orders"
                      onClick={() => setMenu(false)}
                      className="block rounded-lg px-3 py-2 hover:bg-stone-100"
                    >
                      My Orders
                    </Link>
                    <Link
                      href={user.role === 'seller' ? '/dashboard/seller/profile' : '/dashboard/user/profile'}
                      onClick={() => setMenu(false)}
                      className="block rounded-lg px-3 py-2 hover:bg-stone-100"
                    >
                      Profile
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="block w-full rounded-lg px-3 py-2 text-left text-red-600 hover:bg-red-50"
                    >
                      Logout
                    </button>
                  </div>
                )}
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
            className="rounded-lg p-1.5 sm:p-2 lg:hidden hover:bg-stone-100"
            onClick={() => setOpen(!open)}
            aria-label="Menu"
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="space-y-3 border-t bg-white p-4 lg:hidden">
          <form onSubmit={go} className="flex gap-2">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search listings…"
              className="input"
            />
            <button className="btn-primary shrink-0">Search</button>
          </form>
          {[
            ['Home', '/'],
            ['Browse', '/listings'],
            ['Categories', '/categories'],
            ['About', '/about'],
            ['Contact', '/contact'],
            ['Become a Seller', '/become-a-seller'],
          ].map(([t, h]) => (
            <Link key={h} href={h} onClick={() => setOpen(false)} className="block font-medium">
              {t}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}