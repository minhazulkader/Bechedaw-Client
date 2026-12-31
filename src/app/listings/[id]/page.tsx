'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  ImageOff,
  LogIn,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  Tag,
  User,
} from 'lucide-react';
import { apiFetch, fmtBDT, fmtDate, type Me } from '@/lib/api';
import { useSession } from '@/lib/auth-client';
import { useToast } from '@/components/toast';
import { Badge, ErrorBox, Stars } from '@/components/ui';
import ProfileAvatar from '@/components/ProfileAvatar';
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
  category?: { _id?: string; name: string; icon?: string };
  seller?: { _id: string; name?: string; businessName?: string; image?: string };
};

type CheckoutErrors = {
  shippingAddress?: string;
  phone?: string;
};

const OBJECT_ID_RE = /^[0-9a-fA-F]{24}$/;
const PHONE_RE = /^[+\d][\d\s\-()]{5,24}$/;
const FALLBACK_IMG = 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200';

export default function Detail() {
  const { id } = useParams();
  const param = String(id || '');
  const r = useRouter();
  const toast = useToast();
  const { data: session } = useSession();

  const [l, setL] = useState<L | null>(null);
  const [activeImg, setActiveImg] = useState(0);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [failedImgs, setFailedImgs] = useState<Record<string, boolean>>({});
  const [err, setErr] = useState('');

  // Authenticated profile prefill & checkout state
  const [me, setMe] = useState<Me | null>(null);
  const [prefilled, setPrefilled] = useState(false);
  const [addr, setAddr] = useState('');
  const [phone, setPhone] = useState('');
  const [formErrs, setFormErrs] = useState<CheckoutErrors>({});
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
  const userTouchedAddrRef = useRef(false);
  const userTouchedPhoneRef = useRef(false);
  const addrRef = useRef<HTMLTextAreaElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);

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
        setImgLoaded(false);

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
        setImgLoaded(false);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [err, currentUserId, param]);

  // 3) Prefill authenticated buyer's saved profile address & phone in the background.
  useEffect(() => {
    if (!currentUserId) {
      setMe(null);
      setPrefilled(false);
      return;
    }
    let active = true;
    apiFetch('/users/me')
      .then((j) => {
        if (!active || !j?.data) return;
        const profile = j.data as Me;
        setMe(profile);
        let didPrefill = false;
        if (!userTouchedAddrRef.current && profile.address?.trim()) {
          setAddr(profile.address.trim());
          didPrefill = true;
        }
        if (!userTouchedPhoneRef.current && profile.phone?.trim()) {
          setPhone(profile.phone.trim());
          didPrefill = true;
        }
        if (didPrefill) setPrefilled(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [currentUserId]);

  // 4) Sync initial wishlist saved state for authenticated users.
  useEffect(() => {
    if (!currentUserId || !l?._id) {
      setWishSaved(false);
      return;
    }
    let active = true;
    apiFetch('/wishlist')
      .then((j) => {
        if (!active || !Array.isArray(j?.data)) return;
        const found = j.data.some(
          (w: { listing?: { _id?: string } | string }) =>
            String(typeof w.listing === 'string' ? w.listing : w.listing?._id) === String(l._id)
        );
        setWishSaved(found);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [currentUserId, l?._id]);

  // Live sync stock/status/price/reviews when Seller/Admin edits, another Buyer purchases, or SSE reconnects.
  useRealtimeSync(['listing:public', 'review:public'], (ev) => {
    const idStr = l?._id;
    if (!idStr) return;
    const isReconnect = ev.type === 'sync:reconnect';
    if (
      isReconnect ||
      (ev.type === 'listing:public' &&
        (!ev.entityId || ev.entityId === idStr || (ev.slug && ev.slug === l?.slug)))
    ) {
      apiFetch(`/listings/${encodeURIComponent(idStr)}?refresh=1`, {}, Boolean(currentUserId))
        .then((j) => {
          if (j?.data) setL(j.data as L);
        })
        .catch(() => {});
    }
    if (
      isReconnect ||
      (ev.type === 'review:public' && (!ev.listingId || ev.listingId === idStr))
    ) {
      apiFetch(`/reviews/listing/${idStr}`, {}, false)
        .then((rj) => {
          if (Array.isArray(rj?.data)) setReviews(rj.data);
        })
        .catch(() => {});
    }
  });

  function validateCheckout(): CheckoutErrors {
    const next: CheckoutErrors = {};
    const trimmedAddr = addr.trim();
    const trimmedPhone = phone.trim();
    if (trimmedAddr.length < 5) {
      next.shippingAddress = 'Please enter your complete shipping address (at least 5 characters).';
    }
    if (trimmedPhone && (!PHONE_RE.test(trimmedPhone) || trimmedPhone.length > 30)) {
      next.phone = 'Please enter a valid contact phone number (e.g. 01XXXXXXXXX).';
    }
    return next;
  }

  async function buy(e?: React.FormEvent) {
    e?.preventDefault();
    if (!session) {
      r.push('/login');
      return;
    }
    if (!l?._id || busy) return;

    const nextErrs = validateCheckout();
    setFormErrs(nextErrs);
    if (nextErrs.shippingAddress) {
      addrRef.current?.focus();
      return;
    }
    if (nextErrs.phone) {
      phoneRef.current?.focus();
      return;
    }

    setBusy(true);
    try {
      const j = await apiFetch('/payments/checkout', {
        method: 'POST',
        body: JSON.stringify({
          listingId: l._id,
          shippingAddress: addr.trim(),
          phone: phone.trim(),
        }),
      });
      if (j.data?.url) {
        window.location.href = j.data.url;
        return;
      }
      toast('Checkout session created but no redirect URL was returned.', false);
    } catch (error) {
      toast((error as Error).message || 'Could not start checkout.', false);
    } finally {
      setBusy(false);
    }
  }

  async function toggleWish() {
    if (!session) {
      r.push('/login');
      return;
    }
    if (!l?._id || wishBusy) return;
    setWishBusy(true);
    try {
      if (wishSaved) {
        await apiFetch(`/wishlist/${l._id}`, { method: 'DELETE' });
        setWishSaved(false);
        toast('Removed from wishlist');
      } else {
        await apiFetch('/wishlist', { method: 'POST', body: JSON.stringify({ listingId: l._id }) });
        setWishSaved(true);
        toast('Saved to wishlist');
      }
    } catch (error) {
      const msg = (error as Error).message || 'Could not update wishlist';
      if (msg.toLowerCase().includes('already')) setWishSaved(true);
      toast(msg, false);
    } finally {
      setWishBusy(false);
    }
  }

  if (err && !l) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <ErrorBox msg={err} />
        <Link href="/listings" className="btn-outline mt-5">
          <ArrowLeft size={16} /> Back to Browse Listings
        </Link>
      </div>
    );
  }

  if (!l) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-5 h-4 w-44 animate-pulse rounded bg-stone-200" />
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7 xl:col-span-8">
            <div className="aspect-[4/3] max-h-[460px] animate-pulse rounded-2xl bg-stone-200 sm:aspect-[16/10] sm:rounded-3xl" />
            <div className="flex gap-2.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-16 w-20 animate-pulse rounded-xl bg-stone-200" />
              ))}
            </div>
            <div className="h-8 w-2/3 animate-pulse rounded-lg bg-stone-200" />
            <div className="h-24 animate-pulse rounded-2xl bg-stone-100" />
          </div>
          <div className="card h-96 animate-pulse bg-stone-100 lg:col-span-5 xl:col-span-4" />
        </div>
      </div>
    );
  }

  const imgs = l.images?.length ? l.images : [FALLBACK_IMG];
  const safeIdx = Math.min(activeImg, imgs.length - 1);
  const currentSrc = imgs[safeIdx] || FALLBACK_IMG;
  const currentFailed = Boolean(failedImgs[currentSrc]);

  const own = Boolean(
    currentUserId && l.seller?._id && String(l.seller._id) === String(currentUserId)
  );
  const isSoldOut = l.status === 'sold' || (typeof l.stock === 'number' && l.stock <= 0);
  const canBuy = l.status === 'approved' && !isSoldOut;
  const avgRating = reviews.length
    ? reviews.reduce((a, b) => a + b.rating, 0) / reviews.length
    : 0;
  const sessionUser = session?.user as { name?: string; email?: string } | undefined;
  const buyerDisplayName = me?.name || sessionUser?.name || '';
  const buyerDisplayEmail = me?.email || sessionUser?.email || '';

  const selectImg = (nextIdx: number) => {
    const wrapped = (nextIdx + imgs.length) % imgs.length;
    if (wrapped !== safeIdx) {
      setImgLoaded(false);
      setActiveImg(wrapped);
    }
  };

  return (
    <FadeIn className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Top navigation / breadcrumb */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-sm">
        <Link
          href="/listings"
          prefetch={true}
          className="inline-flex items-center gap-1.5 font-medium text-stone-500 transition-colors hover:text-brand-700"
        >
          <ArrowLeft size={15} /> Back to Browse Listings
        </Link>
        {l.category?.name && (
          <Link
            href={l.category._id ? `/listings?category=${l.category._id}` : '/categories'}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-semibold text-stone-600 transition-colors hover:border-brand-300 hover:text-brand-800"
          >
            <Tag size={12} className="text-brand-600" />
            {l.category.name}
          </Link>
        )}
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-12">
        {/* Left Column: Gallery, Details, Seller, Reviews */}
        <div className="min-w-0 lg:col-span-7 xl:col-span-8">
          {/* Product Gallery */}
          <div className="rounded-2xl border border-stone-200/90 bg-white p-3 shadow-sm sm:rounded-3xl sm:p-4">
            <div className="relative aspect-[4/3] max-h-[460px] w-full overflow-hidden rounded-xl bg-white sm:aspect-[16/10] sm:rounded-2xl">
              {!imgLoaded && !currentFailed && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 animate-pulse rounded-xl bg-stone-100"
                />
              )}

              {currentFailed ? (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-xl bg-stone-50 text-stone-400">
                  <ImageOff size={32} />
                  <p className="text-sm font-medium text-stone-500">Image unavailable</p>
                </div>
              ) : (
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentSrc}
                    initial={{ opacity: 0.4 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0.4 }}
                    transition={{ duration: 0.18, ease: EASE_OUT }}
                    className="relative h-full w-full"
                  >
                    <Image
                      src={currentSrc}
                      alt={l.title}
                      fill
                      priority
                      sizes="(max-width: 1023px) 100vw, 62vw"
                      className="object-contain p-2 sm:p-4"
                      unoptimized
                      onLoad={() => setImgLoaded(true)}
                      onError={() =>
                        setFailedImgs((prev) => ({ ...prev, [currentSrc]: true }))
                      }
                    />
                  </motion.div>
                </AnimatePresence>
              )}

              {isSoldOut && (
                <span className="absolute left-3 top-3 rounded-full bg-slate-900/90 px-3.5 py-1 text-xs font-bold uppercase tracking-wide text-white shadow-sm">
                  Sold Out
                </span>
              )}

              {imgs.length > 1 && (
                <>
                  <span className="absolute bottom-3 right-3 rounded-full bg-slate-900/75 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                    {safeIdx + 1} / {imgs.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() => selectImg(safeIdx - 1)}
                    className="absolute left-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-stone-200 bg-white/95 text-slate-700 shadow-sm transition hover:border-brand-300 hover:text-brand-700"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() => selectImg(safeIdx + 1)}
                    className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-stone-200 bg-white/95 text-slate-700 shadow-sm transition hover:border-brand-300 hover:text-brand-700"
                  >
                    <ChevronRight size={18} />
                  </button>
                </>
              )}
            </div>

            {imgs.length > 1 && (
              <div
                className="mt-3 flex gap-2.5 overflow-x-auto pb-1 pt-0.5"
                role="tablist"
                aria-label="Product images"
              >
                {imgs.map((src, i) => {
                  const selected = i === safeIdx;
                  return (
                    <button
                      key={`${src}-${i}`}
                      type="button"
                      role="tab"
                      aria-label={`View image ${i + 1}`}
                      aria-selected={selected}
                      onClick={() => selectImg(i)}
                      className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border bg-white p-1 transition-all duration-150 ${
                        selected
                          ? 'border-brand-600 ring-2 ring-brand-600/25'
                          : 'border-stone-200 opacity-75 hover:border-stone-300 hover:opacity-100'
                      }`}
                    >
                      {failedImgs[src] ? (
                        <span className="flex h-full w-full items-center justify-center text-stone-400">
                          <ImageOff size={16} />
                        </span>
                      ) : (
                        <Image
                          src={src}
                          alt={`${l.title} thumbnail ${i + 1}`}
                          fill
                          sizes="80px"
                          className="object-contain p-1"
                          unoptimized
                          onError={() =>
                            setFailedImgs((prev) => ({ ...prev, [src]: true }))
                          }
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Product Overview & Structured Key Facts */}
          <div className="card mt-6 p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{l.condition}</Badge>
              {l.status !== 'approved' && <Badge>{l.status}</Badge>}
              {!isSoldOut && typeof l.stock === 'number' && l.stock <= 3 && (
                <span className="badge bg-amber-50 text-amber-800 ring-1 ring-amber-200">
                  Only {l.stock} left
                </span>
              )}
            </div>

            <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl">
              {l.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-2">
              <p className="text-2xl font-extrabold tracking-tight text-brand-700 sm:text-3xl">
                {fmtBDT(l.price)}
              </p>
              {reviews.length > 0 && (
                <span className="inline-flex items-center gap-1.5 text-sm text-stone-600">
                  <Stars rating={avgRating} size={15} />
                  <strong className="text-slate-900">{avgRating.toFixed(1)}</strong>
                  <span>
                    ({reviews.length} verified review{reviews.length === 1 ? '' : 's'})
                  </span>
                </span>
              )}
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-stone-100 pt-5 text-sm sm:grid-cols-4">
              <div className="rounded-xl bg-stone-50 p-3">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                  <MapPin size={14} className="shrink-0 text-stone-400" />
                  Location
                </dt>
                <dd className="mt-1 truncate font-semibold text-slate-900">{l.location}</dd>
              </div>

              <div className="rounded-xl bg-stone-50 p-3">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                  <Package size={14} className="shrink-0 text-stone-400" />
                  Availability
                </dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {isSoldOut
                    ? 'Out of stock'
                    : typeof l.stock === 'number'
                      ? `${l.stock} in stock`
                      : 'In stock'}
                </dd>
              </div>

              <div className="rounded-xl bg-stone-50 p-3">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                  <Tag size={14} className="shrink-0 text-stone-400" />
                  Category
                </dt>
                <dd className="mt-1 truncate font-semibold text-slate-900">
                  {l.category?.name || 'Marketplace'}
                </dd>
              </div>

              <div className="rounded-xl bg-stone-50 p-3">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                  <Eye size={14} className="shrink-0 text-stone-400" />
                  Activity
                </dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {l.views} views
                  {typeof l.salesCount === 'number' && l.salesCount > 0
                    ? ` · ${l.salesCount} sold`
                    : ''}
                </dd>
              </div>
            </dl>
          </div>

          {/* Description */}
          <section className="card mt-6 p-5 sm:p-6" aria-labelledby="listing-description-heading">
            <h2 id="listing-description-heading" className="text-lg font-bold text-slate-900">
              Description
            </h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-stone-700 sm:text-base">
              {l.description}
            </p>
          </section>

          {/* Seller Information */}
          <section className="card mt-6 flex items-center gap-4 p-5 sm:p-6" aria-label="Seller information">
            <ProfileAvatar
              src={l.seller?.image}
              name={l.seller?.businessName || l.seller?.name || 'Seller'}
              className="h-12 w-12 shrink-0 text-base"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate font-bold text-slate-900">
                  {l.seller?.businessName || l.seller?.name || 'Bechedaw Seller'}
                </p>
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-800">
                  <ShieldCheck size={12} /> Approved Seller
                </span>
              </div>
              <p className="mt-1 text-sm text-stone-500">
                Ships from {l.location} · Moderated listing on Bechedaw
              </p>
            </div>
          </section>

          {/* Verified Buyer Reviews */}
          <section className="mt-8" aria-labelledby="listing-reviews-heading">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 id="listing-reviews-heading" className="text-xl font-bold text-slate-900">
                Buyer Reviews
              </h2>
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
                  <div key={rv._id} className="card p-4 sm:p-5">
                    <Stars rating={rv.rating} size={15} />
                    <p className="mt-2 text-sm leading-relaxed text-slate-800">{rv.comment}</p>
                    <p className="mt-2 text-xs text-stone-400">
                      {rv.buyer?.name || 'Verified buyer'} · {fmtDate(rv.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="card p-5 text-sm text-stone-500">
                No reviews yet for this item. Verified buyers can leave a review after delivery.
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Purchase & Delivery Panel */}
        <aside className="card h-fit p-5 sm:p-6 lg:sticky lg:top-24 lg:col-span-5 xl:col-span-4">
          {/* Price & Availability Summary */}
          <div className="flex items-baseline justify-between gap-3 border-b border-stone-200 pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Price
              </p>
              <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-brand-700">
                {fmtBDT(l.price)}
              </p>
            </div>
            <span
              className={`badge ${
                isSoldOut
                  ? 'bg-slate-900 text-white'
                  : 'bg-brand-50 text-brand-800 ring-1 ring-brand-200'
              }`}
            >
              {isSoldOut
                ? 'Sold Out'
                : typeof l.stock === 'number'
                  ? `${l.stock} available`
                  : 'Available'}
            </span>
          </div>

          <div className="mt-4">
            <h2 className="text-base font-bold text-slate-900">
              {isSoldOut ? 'Item currently sold out' : 'Confirm delivery details'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-stone-500 sm:text-sm">
              {isSoldOut
                ? 'This listing is out of stock. You can save it to your wishlist or browse similar listings.'
                : 'Review or update your delivery details below before proceeding to Stripe Checkout.'}
            </p>
          </div>

          {own ? (
            <div className="mt-5 space-y-3">
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
                This is your own listing. Buyers will see the checkout form here.
              </p>
              <Link
                href={`/dashboard/seller/listings/${l._id}/edit`}
                className="btn-outline min-h-[44px] w-full"
              >
                Edit Listing / Stock
              </Link>
            </div>
          ) : !isSoldOut ? (
            <form noValidate onSubmit={buy} className="mt-4 space-y-4">
              {/* Authenticated Account Identity Summary (no redundant name/email inputs) */}
              {session && (buyerDisplayName || buyerDisplayEmail) && (
                <div className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs text-stone-600">
                  <div className="flex items-center gap-2 font-semibold text-slate-800">
                    <User size={13} className="shrink-0 text-brand-700" />
                    <span className="truncate">{buyerDisplayName}</span>
                  </div>
                  {buyerDisplayEmail && (
                    <p className="mt-0.5 truncate pl-5 text-stone-500">{buyerDisplayEmail}</p>
                  )}
                  {prefilled && (
                    <p className="mt-1.5 border-t border-stone-200/80 pt-1.5 text-[11px] text-brand-700">
                      Delivery fields prefilled from your profile. You can edit them for this order.
                    </p>
                  )}
                </div>
              )}

              <div>
                <label htmlFor="checkout-address" className="label">
                  Shipping address <span className="text-red-500">*</span>
                </label>
                <textarea
                  ref={addrRef}
                  id="checkout-address"
                  name="shippingAddress"
                  required
                  rows={3}
                  autoComplete="street-address"
                  value={addr}
                  aria-invalid={Boolean(formErrs.shippingAddress)}
                  aria-describedby={
                    formErrs.shippingAddress ? 'checkout-address-error' : 'checkout-address-hint'
                  }
                  onChange={(e) => {
                    userTouchedAddrRef.current = true;
                    setAddr(e.target.value);
                    if (formErrs.shippingAddress) {
                      setFormErrs((prev) => ({ ...prev, shippingAddress: undefined }));
                    }
                  }}
                  placeholder="House, road, area, city (e.g. Dhanmondi, Dhaka)"
                  className={`input placeholder:text-stone-500 ${
                    formErrs.shippingAddress
                      ? '!border-red-400 focus:!border-red-500 focus:!ring-red-100'
                      : ''
                  }`}
                />
                {formErrs.shippingAddress ? (
                  <p
                    id="checkout-address-error"
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600"
                  >
                    <AlertCircle size={13} className="shrink-0" />
                    {formErrs.shippingAddress}
                  </p>
                ) : (
                  <p id="checkout-address-hint" className="mt-1 text-xs text-stone-500">
                    Shared only with the seller to deliver your order.
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="checkout-phone" className="label">
                  Contact phone <span className="font-normal text-stone-400">(optional)</span>
                </label>
                <div className="relative">
                  <Phone
                    size={15}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
                  />
                  <input
                    ref={phoneRef}
                    id="checkout-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    aria-invalid={Boolean(formErrs.phone)}
                    aria-describedby={formErrs.phone ? 'checkout-phone-error' : undefined}
                    onChange={(e) => {
                      userTouchedPhoneRef.current = true;
                      setPhone(e.target.value);
                      if (formErrs.phone) {
                        setFormErrs((prev) => ({ ...prev, phone: undefined }));
                      }
                    }}
                    placeholder="e.g. 01XXXXXXXXX"
                    className={`input min-h-[44px] !pl-10 placeholder:text-stone-500 ${
                      formErrs.phone
                        ? '!border-red-400 focus:!border-red-500 focus:!ring-red-100'
                        : ''
                    }`}
                  />
                </div>
                {formErrs.phone && (
                  <p
                    id="checkout-phone-error"
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600"
                  >
                    <AlertCircle size={13} className="shrink-0" />
                    {formErrs.phone}
                  </p>
                )}
              </div>

              {session ? (
                <button
                  type="submit"
                  disabled={busy || !canBuy}
                  className="btn-primary min-h-[46px] w-full"
                >
                  {busy
                    ? 'Redirecting to Stripe…'
                    : l.status === 'approved'
                      ? `Buy Now — ${fmtBDT(l.price)}`
                      : 'Pending Approval'}
                </button>
              ) : (
                <Link href="/login" className="btn-primary min-h-[46px] w-full">
                  <LogIn size={16} /> Sign in to Buy — {fmtBDT(l.price)}
                </Link>
              )}

              <button
                type="button"
                disabled={wishBusy}
                onClick={toggleWish}
                className={`btn-outline min-h-[44px] w-full ${
                  wishSaved
                    ? '!border-rose-200 !bg-rose-50 !text-rose-700 hover:!bg-rose-100'
                    : '!border-stone-300 !bg-white !text-slate-700 hover:!border-brand-400 hover:!bg-brand-50/40'
                }`}
              >
                <Heart size={16} fill={wishSaved ? 'currentColor' : 'none'} />
                {wishSaved ? 'Saved to Wishlist' : 'Add to Wishlist'}
              </button>
            </form>
          ) : (
            <div className="mt-5 space-y-2.5">
              <button type="button" disabled className="btn-primary min-h-[46px] w-full">
                Sold Out
              </button>
              <button
                type="button"
                disabled={wishBusy}
                onClick={toggleWish}
                className={`btn-outline min-h-[44px] w-full ${
                  wishSaved
                    ? '!border-rose-200 !bg-rose-50 !text-rose-700 hover:!bg-rose-100'
                    : '!border-stone-300 !bg-white !text-slate-700 hover:!border-brand-400 hover:!bg-brand-50/40'
                }`}
              >
                <Heart size={16} fill={wishSaved ? 'currentColor' : 'none'} />
                {wishSaved ? 'Saved to Wishlist' : 'Add to Wishlist'}
              </button>
            </div>
          )}

          <p className="mt-4 border-t border-stone-100 pt-3.5 text-xs leading-relaxed text-stone-500">
            You will be redirected to Stripe Checkout to pay in BDT. The final price is retrieved
            from our server, and your order is confirmed only after backend session verification.
          </p>
        </aside>
      </div>
    </FadeIn>
  );
}
