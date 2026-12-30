import Link from 'next/link';
import Image from 'next/image';
import { MapPin, Eye, Heart, Star, Sparkles } from 'lucide-react';
import { fmtBDT } from '@/lib/api';

export type Listing = {
  _id: string;
  slug?: string;
  title: string;
  description?: string;
  price: number;
  stock?: number;
  condition?: string;
  location?: string;
  images?: string[];
  status?: string;
  featured?: boolean;
  views?: number;
  category?: { _id: string; name: string; icon?: string };
  seller?: { name?: string; businessName?: string };
};

export function statusColor(s = '') {
  const m: Record<string, string> = {
    approved: 'bg-brand-100 text-brand-800',
    paid: 'bg-brand-100 text-brand-800',
    delivered: 'bg-brand-100 text-brand-800',
    pending: 'bg-amber-100 text-amber-800',
    rejected: 'bg-red-100 text-red-800',
    sold: 'bg-blue-100 text-blue-800',
    removed: 'bg-stone-200 text-stone-600',
    shipped: 'bg-violet-100 text-violet-800',
    confirmed: 'bg-sky-100 text-sky-800',
    cancelled: 'bg-red-100 text-red-800',
    failed: 'bg-red-100 text-red-800',
    suspended: 'bg-red-100 text-red-800',
    refund_requested: 'bg-orange-100 text-orange-800',
    refunded: 'bg-orange-100 text-orange-800',
  };
  return m[s] || 'bg-stone-100 text-stone-700';
}

export const Badge = ({ children }: { children: React.ReactNode }) => (
  <span className={`badge ${statusColor(String(children))}`}>{children}</span>
);

export function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  const clamped = Math.max(0, Math.min(5, Math.round(rating)));
  return (
    <span
      className="inline-flex items-center gap-0.5 text-amber-500"
      aria-label={`${clamped} out of 5 stars`}
    >
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={size}
          fill={i < clamped ? 'currentColor' : 'none'}
          className={i < clamped ? 'text-amber-500' : 'text-stone-300'}
        />
      ))}
    </span>
  );
}

export function ListingCard({ l, priority = false }: { l: Listing; priority?: boolean }) {
  const img =
    l.images?.[0] || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=900';
  const isSoldOut = l.status === 'sold' || (typeof l.stock === 'number' && l.stock <= 0);
  const lowStock = !isSoldOut && typeof l.stock === 'number' && l.stock <= 3;

  return (
    <Link
      href={`/listings/${l.slug || l._id}`}
      prefetch={true}
      className="card group flex h-full flex-col overflow-hidden border-stone-200/90 transition-all duration-300 ease-out hover:-translate-y-1 hover:border-brand-300/90 hover:shadow-[0_14px_34px_-12px_rgba(4,120,87,0.18)]"
    >
      <div className="relative aspect-[4/3] shrink-0 overflow-hidden border-b border-stone-100 bg-white">
        <Image
          src={img}
          alt={l.title}
          fill
          priority={priority}
          sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, (max-width: 1279px) 33vw, 25vw"
          className="object-contain p-2.5 transition-transform duration-500 ease-out group-hover:scale-[1.06]"
          unoptimized
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/20 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {l.featured && (
            <span className="badge bg-amber-400 text-stone-950 shadow-sm">
              <Sparkles size={11} /> Featured
            </span>
          )}
          {isSoldOut && <span className="badge bg-slate-900/90 text-white">Sold out</span>}
          {lowStock && (
            <span className="badge bg-amber-50 text-amber-800 ring-1 ring-amber-200">
              {l.stock} left
            </span>
          )}
        </div>
        {l.condition && (
          <span className="badge absolute right-3 top-3 bg-white/95 capitalize text-slate-800 shadow-sm backdrop-blur-sm">
            {l.condition}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-lg font-extrabold tracking-tight text-brand-700">
            {fmtBDT(l.price)}
          </p>
          {typeof l.stock === 'number' && l.stock > 3 && (
            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
              {l.stock} in stock
            </span>
          )}
        </div>
        <h3 className="mt-1 line-clamp-2 min-h-[2.75rem] text-[15px] font-semibold leading-snug text-slate-900 transition-colors group-hover:text-brand-800">
          {l.title}
        </h3>
        {l.description && (
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-stone-500">
            {l.description}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between border-t border-stone-100 pt-3 text-xs text-stone-500">
          <span className="inline-flex min-w-0 items-center gap-1 truncate">
            <MapPin size={13} className="shrink-0 text-stone-400" />
            <span className="truncate">{l.location || 'Bangladesh'}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1">
            <Eye size={13} className="text-stone-400" />
            {l.views || 0}
          </span>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
          <span className="truncate text-stone-500">
            {l.category ? `${l.category.icon || ''} ${l.category.name}` : 'Marketplace'}
          </span>
          <span className="shrink-0 font-semibold text-brand-700 transition-transform duration-200 group-hover:translate-x-1">
            View Details →
          </span>
        </div>
      </div>
    </Link>
  );
}

export const SkeletonGrid = ({ count = 8 }: { count?: number }) => (
  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="card overflow-hidden animate-pulse">
        <div className="aspect-[4/3] bg-stone-200" />
        <div className="space-y-3 p-4">
          <div className="h-5 w-1/3 rounded bg-stone-200" />
          <div className="h-4 w-5/6 rounded bg-stone-200" />
          <div className="h-3 w-full rounded bg-stone-100" />
          <div className="flex justify-between pt-2">
            <div className="h-3 w-1/3 rounded bg-stone-100" />
            <div className="h-3 w-10 rounded bg-stone-100" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

export const Empty = ({ msg }: { msg: string }) => (
  <div className="card p-10 text-center text-stone-500">{msg}</div>
);

export const ErrorBox = ({ msg }: { msg: string }) => (
  <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
    {msg}
  </div>
);

export const Stat = ({
  label,
  value,
  sub,
}: {
  label: string;
  value: React.ReactNode;
  sub?: string;
}) => (
  <div className="card p-5">
    <p className="text-sm text-stone-500">{label}</p>
    <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
    {sub && <p className="mt-1 text-xs text-stone-400">{sub}</p>}
  </div>
);

export const PageHead = ({ title, desc }: { title: string; desc?: string }) => (
  <div className="mb-6">
    <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
    {desc && <p className="mt-1 text-stone-500">{desc}</p>}
  </div>
);

export { Heart };