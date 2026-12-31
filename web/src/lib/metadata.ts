import type { Metadata } from 'next';

export function getSiteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'https://jaz-store.vercel.app'
  ).replace(/\/$/, '');
}

export function isStaging(): boolean {
  return process.env.NEXT_PUBLIC_SITE_ENV === 'staging';
}

export function baseMetadata(options: {
  title?: string;
  description?: string;
  openGraphImage?: string;
  canonical?: string;
  noindex?: boolean;
}): Metadata {
  const siteUrl = getSiteUrl();
  const title = options.title ? `${options.title} | JAz Store` : 'JAz Store';
  const description = options.description || 'Premium essentials for the modern buyer.';
  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    robots: options.noindex ? { index: false, follow: false } : { index: true, follow: true },
    ...(options.canonical ? { alternates: { canonical: options.canonical } } : {}),
    openGraph: {
      title,
      description,
      type: 'website',
      url: options.canonical,
      images: options.openGraphImage ? [{ url: options.openGraphImage }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: options.openGraphImage ? [options.openGraphImage] : undefined,
    },
    icons: {
      icon: '/logo/logo.png',
      apple: '/logo/logo.png',
    },
  };
}

export const noindexMetadata: Metadata = {
  robots: { index: false, follow: false },
  title: 'JAz Store',
  description: 'Premium essentials for the modern buyer.',
};
