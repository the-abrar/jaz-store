'use client';

import { useEffect, useState } from 'react';
import { ProductCard } from './ProductCard';

interface PartialProduct {
  id: string;
  name: string;
  slug: string;
  price: number | string;
  images?: Array<{ url: string }>;
  category?: { name: string } | null;
  stock?: number;
}

export function RecentlyViewed({ excludeId }: { excludeId?: string } = {}) {
  const [items, setItems] = useState<PartialProduct[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('jaz_recently_viewed');
      const parsed = raw ? JSON.parse(raw) : [];
      let list = (parsed as Array<PartialProduct>).slice(0, 6);
      if (excludeId) list = list.filter((p) => p.id !== excludeId);
      setItems(list);
    } catch {
      setItems([]);
    }
  }, [excludeId]);

  if (items.length === 0) return null;

  return (
    <section className="mt-12 space-y-4">
      <h2 className="text-text text-xl font-bold">Recently viewed</h2>
      <div className="scroll-snap-x flex snap-mandatory snap-center gap-4 overflow-x-auto pb-2 sm:grid sm:snap-start sm:grid-cols-2 sm:flex-nowrap sm:gap-4 sm:overflow-visible sm:pb-0 md:grid-cols-3 lg:grid-cols-4 lg:flex-nowrap lg:overflow-visible lg:pb-0">
        {items.map((p) => (
          <div key={p.id} className="snap-aligned shrink-0 snap-start sm:shrink-0">
            <ProductCard
              product={{
                id: p.id,
                name: p.name,
                slug: p.slug,
                price: p.price,
                stock: p.stock ?? 0,
                images: p.images ?? [],
                category: p.category ?? null,
              }}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
