import { getSiteUrl, isStaging } from '@/lib/metadata';
import { MetadataRoute } from 'next';

const DISALLOWED = [
  '/cart',
  '/checkout',
  '/orders',
  '/account',
  '/seller',
  '/admin',
  '/login',
  '/register',
];

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: isStaging() ? ['/'] : DISALLOWED,
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
