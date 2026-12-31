import { getAccessToken, clearTokenCache } from './auth-client';

const rawBase = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api')
  .trim()
  .replace(/\/+$/, '');
const BASE = rawBase.endsWith('/api') ? rawBase : `${rawBase}/api`;

export async function apiFetch<T = any>(path: string, opts: RequestInit = {}, auth = true): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(opts.headers as Record<string, string> | undefined),
  };
  if (auth) {
    const t = await getAccessToken();
    if (t) headers.Authorization = `Bearer ${t}`;
  }
  const res = await fetch(`${BASE}${path}`, { ...opts, headers, credentials: 'include' });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) {
      clearTokenCache();
      clearMeCache();
    }
    throw new Error(body.message || `Request failed (${res.status})`);
  }
  return body as T;
}

export const fmtBDT = (n: number) => '৳' + Number(n || 0).toLocaleString('en-IN');
export const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export type Me = {
  _id: string;
  name: string;
  email: string;
  image?: string;
  role: string;
  sellerStatus?: string;
  phone?: string;
  address?: string;
  businessName?: string;
  businessDescription?: string;
  banned?: boolean;
};

const ME_THROTTLE_MS = 5000;
let meCache: { data: Me; fetchedAt: number } | null = null;
let meInFlight: Promise<Me> | null = null;
let lastKnownRoleKey: string | null = null;

export function clearMeCache() {
  meCache = null;
  meInFlight = null;
  lastKnownRoleKey = null;
}

export function patchMeCache(patch: Partial<Me>) {
  if (meCache) {
    meCache = { data: { ...meCache.data, ...patch }, fetchedAt: meCache.fetchedAt };
  }
}

export function consumeRoleOrStatusChange(
  fresh: Pick<Me, '_id' | 'role' | 'sellerStatus'>,
  sessionRole?: string,
  sessionSellerStatus?: string
): boolean {
  const freshKey = `${fresh._id}:${fresh.role || ''}:${fresh.sellerStatus || ''}`;
  if (lastKnownRoleKey === null) {
    lastKnownRoleKey = freshKey;
    if (sessionRole !== undefined) {
      const sessionKey = `${fresh._id}:${sessionRole || ''}:${sessionSellerStatus || ''}`;
      return sessionKey !== freshKey;
    }
    return false;
  }
  if (lastKnownRoleKey === freshKey) return false;
  const prevUserId = lastKnownRoleKey.split(':')[0];
  lastKnownRoleKey = freshKey;
  return prevUserId === String(fresh._id);
}

export async function fetchMe(opts: { force?: boolean } = {}): Promise<Me> {
  const now = Date.now();
  if (!opts.force && meCache && now - meCache.fetchedAt < ME_THROTTLE_MS) {
    return meCache.data;
  }
  if (meInFlight) return meInFlight;

  const req = apiFetch<{ success: boolean; data: Me }>('/users/me')
    .then((j) => {
      if (!j?.data) throw new Error('Could not load account profile');
      meCache = { data: j.data, fetchedAt: Date.now() };
      return j.data;
    })
    .finally(() => {
      if (meInFlight === req) meInFlight = null;
    });

  meInFlight = req;
  return req;
}
