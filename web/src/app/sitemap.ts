import { apiClient } from '@/lib/api';
import { getSiteUrl } from '@/lib/metadata';
import { MetadataRoute } from 'next';

const siteUrl = getSiteUrl();

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: siteUrl, lastModified: new Date(), changeFrequency: 'daily', priority: 1 },
    {
      url: `${siteUrl}/products`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
  ];

  // Categories
  try {
    const categories = (await apiClient.get('/categories')) ?? [];
    for (const cat of Array.isArray(categories) ? categories : []) {
      if (cat.slug) {
        entries.push({
          url: `${siteUrl}/categories/${cat.slug}`,
          lastModified: new Date(),
          changeFrequency: 'weekly',
          priority: 0.6,
        });
      }
    }
  } catch {
    /* ignore */
  }

  // Products
  try {
    const res = (await apiClient.get('/products?limit=200')) ?? {};
    const products = Array.isArray(res.items) ? res.items : Array.isArray(res) ? res : [];
    for (const p of products) {
      if (p.slug) {
        entries.push({
          url: `${siteUrl}/products/${p.slug}`,
          lastModified: p.updatedAt ? new Date(p.updatedAt) : new Date(),
          changeFrequency: 'weekly',
          priority: 0.7,
        });
      }
    }
  } catch {
    /* ignore */
  }

  // Stores (approved seller profiles with a slug)
  try {
    const profiles = (await apiClient.get('/seller-profile')) ?? [];
    for (const s of Array.isArray(profiles) ? profiles : []) {
      if (s.slug && (s.status === 'APPROVED' || s.status === 'ACTIVE')) {
        entries.push({
          url: `${siteUrl}/stores/${s.slug}`,
          lastModified: new Date(),
          changeFrequency: 'weekly',
          priority: 0.5,
        });
      }
    }
  } catch {
    /* ignore */
  }

  return entries;
}
