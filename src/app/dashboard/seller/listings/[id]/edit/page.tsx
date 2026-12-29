'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import Shell, { sellerLinks } from '@/components/DashboardShell';
import ListingForm from '@/components/ListingForm';
import { ErrorBox } from '@/components/ui';
import { apiFetch } from '@/lib/api';

export default function EditListing() {
  const { id } = useParams();
  const [init, setInit] = useState<any>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    apiFetch(`/listings/${id}`)
      .then((j) =>
        setInit({
          ...j.data,
          category: j.data.category?._id || j.data.category,
          stock: j.data.status === 'sold' ? 0 : typeof j.data.stock === 'number' ? j.data.stock : 1,
        })
      )
      .catch((e) => setErr((e as Error).message || 'Could not load listing.'));
  }, [id]);

  return (
    <Shell
      title="Edit Listing"
      description="Update pricing, stock quantity, details, or photos."
      actions={
        <Link href="/dashboard/seller/listings" className="btn-ghost btn-sm">
          <ArrowLeft size={14} /> My Listings
        </Link>
      }
      links={sellerLinks}
      guard={(m) => m.role === 'seller' && m.sellerStatus === 'approved'}
    >
      {err ? (
        <ErrorBox msg={err} />
      ) : init ? (
        <ListingForm initial={init} />
      ) : (
        <div className="card max-w-2xl space-y-4 p-6">
          <div className="h-10 animate-pulse rounded-xl bg-stone-100" />
          <div className="h-28 animate-pulse rounded-xl bg-stone-100" />
          <div className="h-10 animate-pulse rounded-xl bg-stone-100" />
        </div>
      )}
    </Shell>
  );
}