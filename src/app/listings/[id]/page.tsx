'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import { MapPin, Eye, Heart, ShieldCheck, Package, ArrowLeft } from 'lucide-react';
import { apiFetch, fmtBDT, fmtDate } from '@/lib/api';
import { useSession } from '@/lib/auth-client';
import { useToast } from '@/components/toast';
import { ErrorBox, Badge, Stars } from '@/components/ui';
import { EASE_OUT, FadeIn } from '@/components/motion';
import { useRealtimeSync } from '@/lib/realtime';

type L = {
  _id: string;
  slug?: string;
  title: string;
  description: string;
  price: number;
  stock?: number;
  salesCount?: number;
  condition: string;
  location: string;
  images: string[];
  status: string;
  views: number;
  category?: { name: string };
  seller?: { _id: string; name?: string; businessName?: string };
};

const OBJECT_ID_RE = /^[0-9a-fA-F]{24}$/;

export default function Detail() {
  const { id } = useParams();
  const param = String(id || '');
  const r = useRouter();
  const toast = useToast();
  const { data: session } = useSession();

  const [l, setL] = useState<L | null>(null);
  const [activeImg, setActiveImg] = useState(0);
  const [err, setErr] = useState('');
  const [addr, setAddr] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [wishSaved, setWishSaved] = useState(false);
  const [wishBusy, setWishBusy] = useState(false);
  const [reviews, setReviews] = useState<
    { _id: string; rating: number; comment: string; buyer?: { name?: string }; createdAt: string }[]
  >([]);
  const [reviewsLoaded, setReviewsLoaded] = useState(false);

  const loadedParamRef = useRef<string | null>(null);
  const retriedAuthRef = useRef<string | null>(null);
  const reviewsForRef = useRef<string | null>(null);

  const currentUserId =
    (session?.user as { _id?: string; id?: string } | undefined)?._id ||
    (session?.user as { _id?: string; id?: string } | undefined)?.id ||
    null;

  // 1) Fetch public listing immediately WITHOUT waiting for Better Auth session or JWT token.
  useEffect(() => {
    if (!param || loadedParamRef.current === param) return;
    loadedParamRef.current = param;
    let active = true;
    setErr('');

    if (OBJECT_ID_RE.test(param) && reviewsForRef.current !== param) {
      reviewsForRef.current = param;
      apiFetch(`/reviews/listing/${param}`, {}, false)
        .then((j) => {
          if (active) setReviews(Array.isArray(j.data) ? j.data : []);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setReviewsLoaded(true);
        });
    }

    apiFetch(`/listings/${encodeURIComponent(param)}`, {}, false)
      .then((j) => {
        if (!active) return;
        const data = j.data as L;
        setL(data);
        setActiveImg(0);

        if (
          data.slug &&
          OBJECT_ID_RE.test(param) &&
          param !== data.slug &&
          typeof window !== 'undefined'
        ) {
          window.history.replaceState(null, '', `/listings/${data.slug}`);
        }

        if (data._id && reviewsForRef.current !== data._id) {
          reviewsForRef.current = data._id;
          apiFetch(`/reviews/listing/${data._id}`, {}, false)
            .then((rj) => {
              if (active) setReviews(Array.isArray(rj.data) ? rj.data : []);
            })
            .catch(() => {})
            .finally(() => {
              if (active) setReviewsLoaded(true);
            });
        }
      })
      .catch((e) => {
        if (!active) return;
        setErr((e as Error).message || 'Could not load listing.');
      });

    return () => {
      active = false;
    };
  }, [param]);

  // 2) Retry once with JWT only when a public fetch fails and user is signed in (e.g. own pending/rejected listing).
  useEffect(() => {
    if (!err || !currentUserId || !param || retriedAuthRef.current === `${param}:${currentUserId}`)
      return;
    retriedAuthRef.current = `${param}:${currentUserId}`;
    let active = true;
    apiFetch(`/listings/${encodeURIComponent(param)}`, {}, true)
      .then((j) => {
        if (!active) return;
        setErr('');
        setL(j.data as L);
        setActiveImg(0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [err, currentUserId, param]);

  // Live sync stock/status/price/reviews when Seller/Admin edits or another Buyer purchases.
  useRealtimeSync(['listing:public', 'review:public'], (ev) => {
    const idStr = l?._id;
    if (!idStr) return;
    if (
      ev.type === 'listing:public' &&
      (!ev.entityId || ev.entityId === idStr || (ev.slug && ev.slug === l?.slug))
    ) {
      apiFetch(`/listings/${encodeURIComponent(idStr)}?refresh=1`, {}, Boolean(currentUserId))
        .then((j) => {
          if (j?.data) setL(j.data as L);
        })
        .catch(() => {});
    }
    if (ev.type === 'review:public' && (!ev.listingId || ev.listingId === idStr)) {
      apiFetch(`/reviews/listing/${idStr}`, {}, false)
        .then((rj) => {
          if (Array.isArray(rj?.data)) setReviews(rj.data);
        })
        .catch(() => {});
    }
  });

  async function buy() {
    if (!session) {
      r.push('/login');
      return;
    }
    if (!l?._id) return;
    if (!addr.trim()) {
      toast('Please enter a shipping address', false);
      return;
    }
    setBusy(true);
    try {
      const j = await apiFetch('/payments/checkout', {
        method: 'POST',
        body: JSON.stringify({ listingId: l._id, shippingAddress: addr, phone }),
      });
      if (j.data.url) window.location.href = j.data.url;
      else toast('Checkout session created but no redirect URL', false);
    } catch (e) {
      toast((e as Error).message, false);
    }
    setBusy(false);
  }

  async function wish() {
    if (!session) {
      r.push('/login');
      return;
    }
    if (!l?._id || wishBusy) return;
    setWishBusy(true);
    try {
      await apiFetch('/wishlist', { method: 'POST', body: JSON.stringify({ listingId: l._id }) });
      setWishSaved(true);
      toast('Added to wishlist');
    } catch (e) {
      const msg = (e as Error).message || 'Could not update wishlist';
      if (msg.toLowerCase().includes('already')) setWishSaved(true);
      toast(msg, false);
    } finally {
      setWishBusy(false);
    }
  }

  if (err && !l) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <ErrorBox msg={err} />
        <Link href="/listings" className="btn-outline mt-5">
          <ArrowLeft size={16} /> Back to Browse Listings
        </Link>
      </div>
    );
  }

  if (!l) {
    return (
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="h-4 w-40 animate-pulse rounded bg-stone-200" />
          <div className="aspect-[16/10] animate-pulse rounded-3xl bg-stone-200" />
          <div className="h-8 w-2/3 animate-pulse rounded-lg bg-stone-200" />
          <div className="h-7 w-28 animate-pulse rounded-lg bg-stone-200" />
        </div>
        <div className="card h-80 animate-pulse bg-stone-100" />
      </div>
    );
  }

  const imgs = l.images?.length
    ? l.images
    : ['https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200'];
  const own = Boolean(
    currentUserId && l.seller?._id && String(l.seller._id) === String(currentUserId)
  );
  const isSoldOut = l.status === 'sold' || (typeof l.stock === 'number' && l.stock <= 0);
  const canBuy = l.status === 'approved' && !isSoldOut;
  const avgRating = reviews.length
    ? reviews.reduce((a, b) => a + b.rating, 0) / reviews.length
    : 0;

  return (
    <FadeIn className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <Link
        href="/listings"
        prefetch={true}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-stone-500 transition-colors hover:text-brand-700"
      >
        <ArrowLeft size={15} /> Back to Browse Listings
      </Link>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main Column */}
        <div className="min-w-0 lg:col-span-2">
          <div className="relative aspect-[16/10] max-h-[440px] w-full overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-sm">
            <AnimatePresence mode="wait">
              <motion.div
                key={imgs[activeImg] || imgs[0]}
                initial={{ opacity: 0.45, scale: 1.01 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.45 }}
                transition={{ duration: 0.22, ease: EASE_OUT }}
                className="relative h-full w-full"
              >
                <Image
                  src={imgs[activeImg] || imgs[0]}
                  alt={l.title}
                  fill
                  priority
                  className="object-contain p-2 sm:p-4"
                  unoptimized
                />
              </motion.div>
            </AnimatePresence>
            {isSoldOut && (
              <span className="absolute left-4 top-4 rounded-full bg-slate-900/90 px-3.5 py-1 text-xs font-bold uppercase tracking-wide text-white shadow-sm">
                Sold Out
              </span>
            )}
          </div>

          {imgs.length > 1 && (
            <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
              {imgs.map((src, i) => (
                <button
                  key={src + i}
                  type="button"
                  aria-label={`View image ${i + 1}`}
                  aria-pressed={i === activeImg}
                  onClick={() => setActiveImg(i)}
                  className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all duration-150 ${
                    i === activeImg
                      ? 'scale-[1.03] border-brand-600 shadow-sm'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <Image
                    src={src}
                    alt={`${l.title} ${i + 1}`}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </button>
              ))}
            </div>
          )}

          {/* Essential info tightly grouped for quick mobile scanning */}
          <div className="mt-6">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {l.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
              <p className="text-2xl font-extrabold text-brand-700 sm:text-3xl">
                {fmtBDT(l.price)}
              </p>
              {reviews.length > 0 && (
                <span className="inline-flex items-center gap-1.5 text-sm text-stone-600">
                  <Stars rating={avgRating} size={15} />
                  <b>{avgRating.toFixed(1)}</b> ({reviews.length})
                </span>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2.5 text-sm text-stone-600">
              <span className="inline-flex items-center gap-1">
                <MapPin size={15} /> {l.location}
              </span>
              <span className="inline-flex items-center gap-1">
                <Eye size={15} /> {l.views} views
              </span>
              <span className="inline-flex items-center gap-1">
                <Package size={15} />{' '}
                {isSoldOut
                  ? 'Out of stock'
                  : typeof l.stock === 'number'
                    ? `${l.stock} in stock`
                    : 'Available'}
                {typeof l.salesCount === 'number' && l.salesCount > 0
                  ? ` • ${l.salesCount} sold`
                  : ''}
              </span>
              <Badge>{l.condition}</Badge>
              <Badge>{l.status}</Badge>
              {l.category && <span className="text-stone-500">{l.category.name}</span>}
            </div>
          </div>

          <p className="mt-6 whitespace-pre-wrap leading-relaxed text-stone-700">
            {l.description}
          </p>

          <div className="card mt-8 flex items-center gap-3.5 p-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <ShieldCheck size={22} />
            </span>
            <div>
              <p className="font-semibold text-slate-900">
                Seller: {l.seller?.businessName || l.seller?.name || 'Bechedaw Seller'}
              </p>
              <p className="text-sm text-stone-500">
                Verified by Bechedaw • Pay securely in BDT via Stripe checkout
              </p>
            </div>
          </div>

          <section className="mt-10">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-xl font-bold text-slate-900">Buyer Reviews</h2>
              {reviews.length > 0 && (
                <span className="text-sm text-stone-500">
                  {reviews.length} verified review{reviews.length === 1 ? '' : 's'}
                </span>
              )}
            </div>
            {!reviewsLoaded ? (
              <div className="card h-20 animate-pulse bg-stone-100" />
            ) : reviews.length ? (
              <div className="space-y-3">
                {reviews.map((rv) => (
                  <div key={rv._id} className="card p-4">
                    <Stars rating={rv.rating} size={15} />
                    <p className="mt-1.5 text-sm text-slate-800">{rv.comment}</p>
                    <p className="mt-1.5 text-xs text-stone-400">
                      {rv.buyer?.name} • {fmtDate(rv.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-stone-500">No reviews yet for this item.</p>
            )}
          </section>
        </div>

        {/* Purchase Sidebar */}
        <aside className="card h-fit p-6 lg:sticky lg:top-24">
          <h2 className="text-lg font-bold text-slate-900">
            {isSoldOut ? 'Item sold out' : 'Buy this item'}
          </h2>
          <p className="mt-1 text-sm text-stone-500">
            {isSoldOut
              ? 'This listing is currently out of stock. You can still save it or browse similar items.'
              : 'Enter delivery details. Final price is confirmed server-side in BDT at checkout.'}
          </p>

          {!isSoldOut && (
            <>
              <label className="label mt-4">Shipping address *</label>
              <textarea
                className="input"
                rows={3}
                value={addr}
                onChange={(e) => setAddr(e.target.value)}
                placeholder="House, road, area, city"
              />
              <label className="label mt-3">Phone</label>
              <input
                className="input min-h-[44px]"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
              />
            </>
          )}

          {own ? (
            <div className="mt-4 space-y-2">
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                This is your own listing.
              </p>
              <Link
                href={`/dashboard/seller/listings/${l._id}/edit`}
                className="btn-outline min-h-[44px] w-full"
              >
                Edit Listing / Stock
              </Link>
            </div>
          ) : (
            <>
              <button
                type="button"
                disabled={busy || !canBuy}
                onClick={buy}
                className="btn-primary mt-5 min-h-[46px] w-full"
              >
                {busy
                  ? 'Creating checkout…'
                  : isSoldOut
                    ? 'Sold Out'
                    : l.status === 'approved'
                      ? `Buy Now — ${fmtBDT(l.price)}`
                      : 'Pending Approval'}
              </button>
              <button
                type="button"
                disabled={wishBusy}
                onClick={wish}
                className={`btn-ghost mt-3 min-h-[44px] w-full ${
                  wishSaved ? '!text-rose-600 hover:!bg-rose-50' : ''
                }`}
              >
                <motion.span
                  key={wishSaved ? 'saved' : 'unsaved'}
                  initial={{ scale: wishSaved ? 0.75 : 1 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                  className="inline-flex"
                >
                  <Heart size={16} fill={wishSaved ? 'currentColor' : 'none'} />
                </motion.span>
                {wishSaved ? 'Saved to Wishlist' : 'Add to Wishlist'}
              </button>
            </>
          )}

          <p className="mt-3 text-xs text-stone-400">
            You will be redirected to Stripe Checkout. Orders confirm only after backend payment
            verification.
          </p>
        </aside>
      </div>
    </FadeIn>
  );
}