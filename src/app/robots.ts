import type { MetadataRoute } from 'next';

const siteUrl = (
  process.env.NEXT_PUBLIC_APP_URL ||
  process.env.BETTER_AUTH_URL ||
  'http://localhost:3000'
)
  .trim()
  .replace(/\/+$/, '');

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/dashboard/',
          '/api/',
          '/auth/',
          '/login',
          '/register',
          '/unauthorized',
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
