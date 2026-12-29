'use client';

import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import Shell, { userLinks } from '@/components/DashboardShell';
import { apiFetch } from '@/lib/api';
import { ListingCard, Empty, ErrorBox, type Listing } from '@/components/ui';
import { useToast } from '@/components/toast';
import { StaggerGroup, StaggerItem } from '@/components/motion';

export default function WishlistPage() {
  const toast = useToast();
  const [items, setItems] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  async function load() {
    setLoading(true);
    setErr('');
    try {
      const j = await apiFetch('/wishlist');
      setItems(
        Array.isArray(j.data)
          ? j.data.map((w: { listing: Listing }) => w.listing).filter(Boolean)
          : []
      );
    } catch (e) {
      setErr((e as Error).message || 'Could not load wishlist.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function remove(id: string) {
    try {
      await apiFetch(`/wishlist/${id}`, { method: 'DELETE' });
      toast('Removed from wishlist');
      void load();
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
