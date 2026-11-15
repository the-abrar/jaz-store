'use client';

import * as React from 'react';

interface ProductJSONLDProps {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  price: number | string;
  currency?: string;
  availability?: string;
  brand?: string | null;
  sku?: string | null;
  aggregateRating?: {
    ratingValue: number;
    reviewCount: number;
  } | null;
  condition?: string;
}

export function ProductJSONLD({
  id,
  name,
  slug,
  description,
  image,
  price,
  currency = 'LKR',
  availability = 'https://schema.org/InStock',
  brand = null,
  sku = null,
  aggregateRating = null,
  condition = 'https://schema.org/NewCondition',
}: ProductJSONLDProps) {
  const numPrice = Number(price);
  const payload: Record<string, unknown> = {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    '@id': `${slug}`,
    name,
    description,
    image,
    url: slug,
    brand: brand ? { '@type': 'Brand', name: brand } : undefined,
    sku: sku ?? undefined,
    condition,
    offers: {
      '@type': 'Offer',
      priceCurrency: currency,
      price: numPrice,
      availability,
      itemCondition: condition,
      priceValidUntil: undefined,
    },
  };

  if (aggregateRating) {
    payload['aggregateRating'] = {
      '@type': 'AggregateRating',
      ratingValue: aggregateRating.ratingValue,
      reviewCount: aggregateRating.reviewCount,
    };
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(payload) }}
    />
  );
}
