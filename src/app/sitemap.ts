import type { MetadataRoute } from 'next';

const siteUrl = (
  process.env.NEXT_PUBLIC_APP_URL ||
  process.env.BETTER_AUTH_URL ||
  'http://localhost:3000'
)
  .trim()
  .replace(/\/+$/, '');

const rawApi = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api')
  .trim()
  .replace(/\/+$/, '');
const apiBase = rawApi.endsWith('/api') ? rawApi : `${rawApi}/api`;

const STATIC_ROUTES: Array<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
  priority: number;
}> = [
  { path: '', changeFrequency: 'daily', priority: 1 },
  { path: '/listings', changeFrequency: 'hourly', priority: 0.9 },
  { path: '/categories', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/become-a-seller', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/about', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/contact', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/terms', changeFrequency: 'yearly', priority: 0.3 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map((r) => ({
    url: `${siteUrl}${r.path}`,
    lastModified: now,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));

  try {
    const res = await fetch(`${apiBase}/listings?sort=newest&limit=100`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const json = await res.json();
      const items = Array.isArray(json?.data) ? json.data : [];
      for (const item of items) {
        const key = item?.slug || item?._id;
        if (!key) continue;
        entries.push({
          url: `${siteUrl}/listings/${encodeURIComponent(String(key))}`,
          lastModified: item?.updatedAt ? new Date(item.updatedAt) : now,
          changeFrequency: 'daily',
          priority: 0.8,
        });
      }
    }
  } catch {
    // Gracefully emit static routes if backend API is unavailable during build.
  }

  return entries;
}
