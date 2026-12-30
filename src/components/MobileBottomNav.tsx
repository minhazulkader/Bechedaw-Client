'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Compass, Package, PlusCircle, ShoppingBag, Store, User } from 'lucide-react';
import { useSession } from '@/lib/auth-client';

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const user = session?.user as { role?: string; sellerStatus?: string } | undefined;

  const isAdmin = user?.role === 'admin';
  const isApprovedSeller = user?.role === 'seller' && user?.sellerStatus === 'approved';

  const accountHref = !user
    ? '/login'
    : isAdmin
      ? '/dashboard/admin'
      : user.role === 'seller'
        ? '/dashboard/seller'
        : '/dashboard/user';

  const ordersHref = isAdmin
    ? '/dashboard/admin/orders'
    : isApprovedSeller
      ? '/dashboard/seller/sales'
      : '/dashboard/user/orders';

  const sellItem = isAdmin
    ? { label: 'Listings', href: '/dashboard/admin/listings', Icon: Package }
    : isApprovedSeller
      ? { label: 'Sell', href: '/dashboard/seller/listings/new', Icon: PlusCircle }
      : { label: 'Sell', href: '/become-a-seller', Icon: Store };

  const items = [
    {
      label: 'Browse',
      href: '/listings',
      Icon: Compass,
      active: pathname === '/listings' || pathname.startsWith('/listings/'),
    },
    {
      label: sellItem.label,
      href: sellItem.href,
      Icon: sellItem.Icon,
      active:
        pathname === sellItem.href ||
        (sellItem.href === '/dashboard/seller/listings/new' &&
          pathname.startsWith('/dashboard/seller/listings')),
    },
    {
      label: isApprovedSeller ? 'Sales' : 'Orders',
      href: ordersHref,
      Icon: ShoppingBag,
      active:
        Boolean(user) &&
        (pathname.startsWith('/dashboard/user/orders') ||
          pathname.startsWith('/dashboard/seller/sales') ||
          pathname.startsWith('/dashboard/admin/orders')),
    },
    {
      label: user ? 'Account' : 'Login',
      href: accountHref,
      Icon: User,
      active: user
        ? pathname === accountHref ||
          (pathname.startsWith('/dashboard/') &&
            !pathname.startsWith('/dashboard/user/orders') &&
            !pathname.startsWith('/dashboard/seller/sales') &&
            !pathname.startsWith('/dashboard/admin/orders') &&
            !pathname.startsWith('/dashboard/seller/listings') &&
            !pathname.startsWith('/dashboard/admin/listings'))
        : pathname === '/login' || pathname === '/register',
    },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200/95 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_-10px_rgba(15,23,42,0.12)] backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid h-16 max-w-lg grid-cols-4">
        {items.map(({ label, href, Icon, active }) => (
          <Link
            key={label}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={`relative flex min-h-[48px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold transition-colors ${
              active ? 'text-brand-700' : 'text-stone-500 hover:text-slate-900'
            }`}
          >
            {active && (
              <span
                aria-hidden="true"
                className="absolute top-0 h-0.5 w-10 rounded-full bg-brand-700"
              />
            )}
            <Icon size={20} strokeWidth={active ? 2.3 : 1.9} />
            <span className="truncate">{label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
