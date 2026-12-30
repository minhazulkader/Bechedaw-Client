'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import Shell, { userLinks } from '@/components/DashboardShell';
import { apiFetch } from '@/lib/api';
import { ListingCard, Empty, ErrorBox, type Listing } from '@/components/ui';
import { useToast } from '@/components/toast';
import { StaggerGroup, StaggerItem } from '@/components/motion';
import { useRealtimeSync } from '@/lib/realtime';

export default function WishlistPage() {
  const toast = useToast();
  const [items, setItems] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const hasLoadedRef = useRef(false);
  const reqIdRef = useRef(0);

  const load = useCallback(async (silent = false) => {
    const reqId = ++reqIdRef.current;
    if (!hasLoadedRef.current && !silent) setLoading(true);
    if (!silent) setErr('');
    try {
      const j = await apiFetch('/wishlist');
      if (reqId !== reqIdRef.current) return;
      setItems(
        Array.isArray(j.data)
          ? j.data.map((w: { listing: Listing }) => w.listing).filter(Boolean)
          : []
      );
      hasLoadedRef.current = true;
      setErr('');
    } catch (e) {
      if (reqId !== reqIdRef.current) return;
      if (!silent || !hasLoadedRef.current) {
        setErr((e as Error).message || 'Could not load wishlist.');
      }
    } finally {
      if (reqId === reqIdRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeSync(['wishlist:updated', 'listing:public'], () => {
    void load(true);
  });

  async function remove(id: string) {
    try {
      await apiFetch(`/wishlist/${id}`, { method: 'DELETE' });
      reqIdRef.current += 1;
      setItems((prev) => prev.filter((item) => item._id !== id));
      toast('Removed from wishlist');
    } catch (e) {
      toast((e as Error).message, false);
    }
  }

  return (
    <Shell
      title="My Wishlist"
      description="Items you have saved for later."
      links={userLinks}
      guard={() => true}
    >
      {err && (
        <div className="mb-4">
          <ErrorBox msg={err} />
        </div>
      )}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card h-72 animate-pulse bg-stone-100" />
          ))}
        </div>
      ) : items.length ? (
        <StaggerGroup className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((l) => (
            <StaggerItem key={l._id} className="flex flex-col">
              <div className="flex-1">
                <ListingCard l={l} />
              </div>
              <button
                className="btn-ghost btn-sm mt-2 w-full !text-red-600 hover:!bg-red-50"
                onClick={() => void remove(l._id)}
              >
                <Trash2 size={14} /> Remove from Wishlist
              </button>
            </StaggerItem>
          ))}
        </StaggerGroup>
      ) : (
        <Empty msg="Your wishlist is empty. Tap the heart on any listing to save it here." />
      )}
    </Shell>
  );
}
