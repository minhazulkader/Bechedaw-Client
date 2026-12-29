'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Mail, MapPin, Phone, ShoppingBag } from 'lucide-react';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);

  return (
    <footer className="mt-16 bg-brand-950 text-brand-50">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <p className="flex items-center gap-2 text-xl font-extrabold">
            <span className="rounded-xl bg-brand-600 p-1.5 text-white">
              <ShoppingBag size={20} />
            </span>
            Bechedaw
          </p>
          <p className="mt-3 text-sm leading-relaxed text-brand-100/80">
            Bangladesh&apos;s trusted community buy &amp; sell marketplace. Buy pre-loved treasures,
            sell what you no longer need — safely.
          </p>
        </div>

        <div>
          <h4 className="mb-3 font-bold text-white">Quick Links</h4>
          <ul className="space-y-2 text-sm text-brand-100/80">
            {[
              ['Browse Listings', '/listings'],
              ['Categories', '/categories'],
              ['Become a Seller', '/become-a-seller'],
              ['About Us', '/about'],
              ['Contact', '/contact'],
              ['Terms & Privacy', '/terms'],
            ].map(([t, h]) => (
              <li key={h}>
                <Link href={h} className="transition-colors hover:text-white">
                  {t}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="mb-3 font-bold text-white">Account</h4>
          <ul className="space-y-2 text-sm text-brand-100/80">
            {[
              ['Login', '/login'],
              ['Register', '/register'],
              ['Buyer Dashboard', '/dashboard/user'],
              ['Seller Dashboard', '/dashboard/seller'],
              ['Admin Dashboard', '/dashboard/admin'],
            ].map(([t, h]) => (
              <li key={h}>
                <Link href={h} className="transition-colors hover:text-white">
                  {t}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="mb-3 font-bold text-white">Contact &amp; Newsletter</h4>
          <ul className="space-y-2 text-sm text-brand-100/80">
            <li className="flex items-center gap-2">
              <MapPin size={16} className="shrink-0" /> Dhaka, Bangladesh
            </li>
            <li className="flex items-center gap-2">
              <Mail size={16} className="shrink-0" /> hello@bechedaw.com
            </li>
            <li className="flex items-center gap-2">
              <Phone size={16} className="shrink-0" /> +880 1700-000000
            </li>
          </ul>
          {done ? (
            <p className="mt-4 rounded-xl bg-brand-900 p-3 text-sm text-brand-100">
              Thanks for subscribing!
            </p>
          ) : (
            <form
              className="mt-4 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (email.trim()) setDone(true);
              }}
            >
              <input
                type="email"
                required
                aria-label="Email address for newsletter"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email for deals"
                className="input min-w-0 flex-1 !border-brand-800 !bg-brand-900 text-white placeholder:text-brand-300"
              />
              <button className="btn shrink-0 !bg-amber-400 !text-brand-950 hover:!bg-amber-300">
                Subscribe
              </button>
            </form>
          )}
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-brand-100/60">
        © {new Date().getFullYear()} Bechedaw.com — All rights reserved.
      </div>
    </footer>
  );
}
