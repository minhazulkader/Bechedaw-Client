'use client';

import { useState } from 'react';
import type { Me } from '@/lib/api';

export const PROFILE_UPDATED_EVENT = 'bechedaw:profile-updated';

export function emitProfileUpdated(user: Partial<Me>) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PROFILE_UPDATED_EVENT, { detail: user }));
  }
}

function isValidImageUrl(url?: string | null): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) || trimmed.startsWith('blob:') || trimmed.startsWith('/');
}

export default function ProfileAvatar({
  src,
  name,
  className = 'h-10 w-10 text-sm',
}: {
  src?: string | null;
  name?: string | null;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const cleanSrc = typeof src === 'string' ? src.trim() : '';
  const showImage = isValidImageUrl(cleanSrc) && failedSrc !== cleanSrc;
  const initial = (name || '?').trim().charAt(0).toUpperCase() || '?';

  if (showImage) {
    return (
      <img
        src={cleanSrc}
        alt={name || 'Profile avatar'}
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(cleanSrc)}
        className={`shrink-0 rounded-full bg-stone-100 object-cover ${className}`}
      />
    );
  }

  return (
    <span
      aria-label={name ? `${name} avatar` : 'User avatar'}
      className={`flex shrink-0 items-center justify-center rounded-full bg-emerald-600 font-bold text-white ${className}`}
    >
      {initial}
    </span>
  );
}