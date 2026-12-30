'use client';

import Link from 'next/link';
import { useState } from 'react';
import { MapPin, ShoppingBag } from 'lucide-react';

const SOCIAL_ITEMS = [
  {
    name: 'X',
    url: process.env.NEXT_PUBLIC_SOCIAL_X_URL?.trim() || '',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    name: 'Facebook',
    url: process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK_URL?.trim() || '',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M13.5 21v-7.5h2.55l.38-3H13.5V8.6c0-.87.24-1.46 1.49-1.46h1.59V4.46c-.28-.04-1.22-.12-2.32-.12-2.3 0-3.87 1.4-3.87 3.98V10.5H7.8v3h2.59V21h3.11z" />
      </svg>
    ),
  },
  {
    name: 'Instagram',
    url: process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM_URL?.trim() || '',
    icon: (
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4 fill-none stroke-current"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    ),
  },
];

function isValidHttpUrl(url: string) {
  return /^https?:\/\/.+/i.test(url);
}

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
          <div className="mt-4 flex items-center gap-2.5" aria-label="Social media">
            {SOCIAL_ITEMS.map(({ name, url, icon }) =>
              isValidHttpUrl(url) ? (
                <a
                  key={name}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={name}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-brand-100 transition-colors hover:border-amber-300/60 hover:bg-white/15 hover:text-white"
                >
                  {icon}
                </a>
              ) : (
                <span
                  key={name}
                  role="img"
                  aria-label={`${name} (profile URL not yet configured)`}
                  title={`${name} profile URL not yet configured`}
                  className="inline-flex h-9 w-9 cursor-default items-center justify-center rounded-full border border-white/15 bg-white/5 text-brand-100/70"
                >
                  {icon}
                </span>
              )
            )}
          </div>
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
