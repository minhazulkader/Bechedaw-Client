'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { SlidersHorizontal, X, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { apiFetch, fmtBDT } from '@/lib/api';
import { ListingCard, SkeletonGrid, Empty, ErrorBox, type Listing } from '@/components/ui';
import { EASE_OUT, StaggerGroup, StaggerItem } from '@/components/motion';
import { useRealtimeSync } from '@/lib/realtime';

type Cat = { _id: string; name: string; icon?: string };
type Page = {
  data: Listing[];
  pagination: { page: number; totalPages: number; totalResults: number; pageSize: number };
};

function Browse() {
  const sp = useSearchParams();
  const r = useRouter();
  const [items, setItems] = useState<Listing[]>([]);
  const [page, setPage] = useState<Page | null>(null);
  const [cats, setCats] = useState<Cat[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const val = (k: string) => sp.get(k) || '';
  const queryString = sp.toString();

  // Controlled local drafts for text/number inputs so Apply or Enter both work cleanly.
  const [searchDraft, setSearchDraft] = useState(val('search'));
  const [locDraft, setLocDraft] = useState(val('location'));
  const [minDraft, setMinDraft] = useState(val('minPrice'));
  const [maxDraft, setMaxDraft] = useState(val('maxPrice'));

  useEffect(() => {
    setSearchDraft(sp.get('search') || '');
    setLocDraft(sp.get('location') || '');
    setMinDraft(sp.get('minPrice') || '');
    setMaxDraft(sp.get('maxPrice') || '');
  }, [queryString, sp]);

  function updateParams(patch: Record<string, string>) {
    const p = new URLSearchParams(sp.toString());
    Object.entries(patch).forEach(([k, v]) => {
      if (v) p.set(k, v);
      else p.delete(k);
    });
    if (!('page' in patch)) p.delete('page');
    r.push(p.toString() ? `/listings?${p.toString()}` : '/listings');
  }

  function applyTextFilters(e?: React.FormEvent) {
    e?.preventDefault();
    updateParams({
      search: searchDraft.trim(),
      location: locDraft.trim(),
      minPrice: minDraft.trim(),
      maxPrice: maxDraft.trim(),
    });
    setFiltersOpen(false);
  }

  const hasLoadedRef = useRef(false);
  const reqIdRef = useRef(0);
  const queryRef = useRef(queryString);
  queryRef.current = queryString;

  const loadCats = useCallback(() => {
    apiFetch('/categories', {}, false)
      .then((j) => setCats(Array.isArray(j.data) ? j.data : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadCats();
  }, [loadCats]);

  const loadListings = useCallback(async (qs = queryRef.current, silent = false) => {
    const reqId = ++reqIdRef.current;
    if (!hasLoadedRef.current && !silent) setLoading(true);
    if (!silent) setErr('');
    try {
      const j: Page = await apiFetch(`/listings?${qs}`, {}, false);
      if (reqId !== reqIdRef.current) return;
      setItems(Array.isArray(j.data) ? j.data : []);
      setPage(j);
      hasLoadedRef.current = true;
      setErr('');
    } catch (e) {
      if (reqId !== reqIdRef.current) return;
      if (!silent || !hasLoadedRef.current) {
        setErr((e as Error).message || 'Could not load listings.');
      }
    } finally {
      if (reqId === reqIdRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadListings(queryString);
  }, [queryString, loadListings]);

  useRealtimeSync(['listing:public', 'category:updated'], (ev) => {
    if (ev.type === 'category:updated') loadCats();
    void loadListings(queryRef.current, true);
  });

  const catName = (id: string) => cats.find((c) => c._id === id)?.name || 'Category';

  const activeFilters: { key: string; label: string }[] = [];
  if (val('search')) activeFilters.push({ key: 'search', label: `"${val('search')}"` });
  if (val('category')) activeFilters.push({ key: 'category', label: catName(val('category')) });
  if (val('condition')) activeFilters.push({ key: 'condition', label: val('condition') });
  if (val('location')) activeFilters.push({ key: 'location', label: val('location') });
  if (val('minPrice')) activeFilters.push({ key: 'minPrice', label: `Min ${fmtBDT(Number(val('minPrice')))}` });
  if (val('maxPrice')) activeFilters.push({ key: 'maxPrice', label: `Max ${fmtBDT(Number(val('maxPrice')))}` });

  const currentPage = page?.pagination.page || 1;
  const totalPages = page?.pagination.totalPages || 1;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Browse Listings
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            {page
              ? `${page.pagination.totalResults} approved listing${page.pagination.totalResults === 1 ? '' : 's'} available`
              : 'Search the Bechedaw marketplace'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
            className="btn-outline btn-sm cursor-pointer disabled:cursor-not-allowed lg:hidden"
          >
            <SlidersHorizontal size={15} />
            Filters{activeFilters.length ? ` (${activeFilters.length})` : ''}
          </button>

          <select
            aria-label="Sort listings"
            className="input browse-select !w-auto min-h-[38px] cursor-pointer !py-1.5 text-xs disabled:cursor-not-allowed sm:text-sm"
            value={val('sort') || 'newest'}
            onChange={(e) => updateParams({ sort: e.target.value })}
          >
            <option value="newest" className="cursor-pointer disabled:cursor-not-allowed">Newest first</option>
            <option value="price-asc" className="cursor-pointer disabled:cursor-not-allowed">Price: Low to High</option>
            <option value="price-desc" className="cursor-pointer disabled:cursor-not-allowed">Price: High to Low</option>
            <option value="popular" className="cursor-pointer disabled:cursor-not-allowed">Most popular</option>
          </select>
        </div>
      </div>

      {val('payment') === 'cancelled' && (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-800">
          Checkout was cancelled — no payment was taken and you are still logged in. You can try
          again from any listing.
        </p>
      )}

      {/* Filter Panel — collapsible on mobile, always open on lg+ */}
      <form
        onSubmit={applyTextFilters}
        className={`card mt-5 p-4 ${filtersOpen ? 'block' : 'hidden lg:block'}`}
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
            />
            <input
              className="input !pl-10"
              placeholder="Search title or description…"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
            />
          </div>
          <select
            aria-label="Filter by category"
            className="input browse-select cursor-pointer disabled:cursor-not-allowed"
            value={val('category')}
            onChange={(e) => updateParams({ category: e.target.value })}
          >
            <option value="" className="cursor-pointer disabled:cursor-not-allowed">All categories</option>
            {cats.map((c) => (
              <option key={c._id} value={c._id} className="cursor-pointer disabled:cursor-not-allowed">
                {c.icon} {c.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by condition"
            className="input browse-select cursor-pointer disabled:cursor-not-allowed"
            value={val('condition')}
            onChange={(e) => updateParams({ condition: e.target.value })}
          >
            <option value="" className="cursor-pointer disabled:cursor-not-allowed">All conditions</option>
            <option value="new" className="cursor-pointer disabled:cursor-not-allowed">New</option>
            <option value="like-new" className="cursor-pointer disabled:cursor-not-allowed">Like-new</option>
            <option value="used" className="cursor-pointer disabled:cursor-not-allowed">Used</option>
            <option value="refurbished" className="cursor-pointer disabled:cursor-not-allowed">Refurbished</option>
          </select>
          <input
            className="input"
            placeholder="Location (e.g. Dhaka)"
            value={locDraft}
            onChange={(e) => setLocDraft(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              className="input"
              placeholder="Min ৳"
              value={minDraft}
              onChange={(e) => setMinDraft(e.target.value)}
            />
            <input
              type="number"
              min={0}
              className="input"
              placeholder="Max ৳"
              value={maxDraft}
              onChange={(e) => setMaxDraft(e.target.value)}
            />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
          {activeFilters.length > 0 && (
            <button
              type="button"
              className="btn-ghost btn-sm cursor-pointer disabled:cursor-not-allowed"
              onClick={() => {
                setFiltersOpen(false);
                r.push('/listings');
              }}
            >
              Reset all
            </button>
          )}
          <button type="submit" className="btn-primary btn-sm cursor-pointer disabled:cursor-not-allowed">
            Apply filters
          </button>
        </div>
      </form>

      {/* Active filter indicator chips */}
      {activeFilters.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-stone-500">Active:</span>
          {activeFilters.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => updateParams({ [f.key]: '' })}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold capitalize text-brand-800 transition hover:bg-brand-100 disabled:cursor-not-allowed"
            >
              {f.label}
              <X size={12} aria-hidden="true" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => r.push('/listings')}
            className="cursor-pointer text-xs font-semibold text-stone-500 underline-offset-2 hover:text-slate-800 hover:underline disabled:cursor-not-allowed"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Results with subtle transition */}
      <div className="mt-7">
        <AnimatePresence mode="wait">
          {err ? (
            <motion.div
              key="err"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <ErrorBox msg={err} />
            </motion.div>
          ) : loading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
            >
              <SkeletonGrid count={8} />
            </motion.div>
          ) : items.length ? (
            <motion.div
              key={`results-${queryString}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
            >
              <StaggerGroup className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {items.map((l) => (
                  <StaggerItem key={l._id}>
                    <ListingCard l={l} />
                  </StaggerItem>
                ))}
              </StaggerGroup>
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <Empty msg="No listings match your filters. Try widening the price range or clearing filters." />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Pagination */}
      {page && totalPages > 1 && (
        <nav
          aria-label="Pagination"
          className="mt-10 flex flex-wrap items-center justify-center gap-2"
        >
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => updateParams({ page: String(currentPage - 1) })}
            className="btn-ghost btn-sm cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft size={16} /> Prev
          </button>
          {Array.from({ length: totalPages }).map((_, i) => {
            const pNum = i + 1;
            return (
              <button
                key={pNum}
                type="button"
                aria-current={currentPage === pNum ? 'page' : undefined}
                onClick={() => updateParams({ page: String(pNum) })}
                className={`min-h-[38px] min-w-[38px] cursor-pointer rounded-full px-3 text-sm font-semibold transition disabled:cursor-not-allowed ${
                  currentPage === pNum
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'border border-stone-200 bg-white text-slate-700 hover:border-brand-300'
                }`}
              >
                {pNum}
              </button>
            );
          })}
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => updateParams({ page: String(currentPage + 1) })}
            className="btn-ghost btn-sm cursor-pointer disabled:cursor-not-allowed"
          >
            Next <ChevronRight size={16} />
          </button>
        </nav>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="mb-6 h-9 w-56 animate-pulse rounded-lg bg-stone-200" />
          <SkeletonGrid count={8} />
        </div>
      }
    >
      <Browse />
    </Suspense>
  );
}