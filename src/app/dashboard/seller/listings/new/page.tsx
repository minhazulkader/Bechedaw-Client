'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import Shell, { sellerLinks } from '@/components/DashboardShell';
import ListingForm from '@/components/ListingForm';

export default function NewListing() {
  return (
    <Shell
      title="Create Listing"
      description="New listings start as pending and appear publicly after admin approval."
      actions={
        <Link href="/dashboard/seller/listings" className="btn-ghost btn-sm">
          <ArrowLeft size={14} /> My Listings
        </Link>
      }
      links={sellerLinks}
      guard={(m) => m.role === 'seller' && m.sellerStatus === 'approved'}
    >
      <ListingForm />
    </Shell>
  );
}
