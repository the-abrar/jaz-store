'use client';

import { ProductsGrid } from '@/components/products/ProductCard';
import { ProductFilters } from '@/components/products/ProductFilters';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import React from 'react';

interface ProductItem {
  id: string;
  name: string;
  slug: string;
  category: { name: string; slug?: string } | null;
  price: number | string;
  stock: number;
  images: Array<{ url: string }>;
  isFeatured?: boolean;
  averageRating: number | null;
  seller?: { name: string; sellerProfile?: { storeName: string; slug: string } | null };
}

export default function ProductsPage() {
  const [products, setProducts] = React.useState<ProductItem[]>([]);
  const [categories, setCategories] = React.useState<Array<{ name: string; slug: string }>>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let mounted = true;
    apiClient
      .get('/products?limit=100')
      .then((res) => {
        if (!mounted) return;
        const items = Array.isArray(res?.items) ? res.items : [];
        setProducts(items);
        const catMap = new Map<string, { name: string; slug: string }>();
        items.forEach((p: ProductItem) => {
          if (p.category?.slug) {
            catMap.set(p.category.slug, {
              name: p.category.name,
              slug: p.category.slug,
            });
          }
        });
        setCategories(Array.from(catMap.values()));
        setLoading(false);
      })
      .catch(() => setLoading(false));
    return () => {
      mounted = false;
    };
  }, []);

  const [filters, setFilters] = React.useState({
    search: '',
    category: 'all',
    minPrice: '',
    maxPrice: '',
    inStock: false,
    sort: 'newest',
    minRating: 0,
  });

  let filtered = products;
  if (filters.search) {
    const q = filters.search.toLowerCase();
    filtered = filtered.filter((p) => p.name.toLowerCase().includes(q));
  }
  if (filters.category !== 'all') {
    filtered = filtered.filter((p) => p.category?.slug === filters.category);
  }
  if (filters.minPrice) {
    filtered = filtered.filter((p) => Number(p.price) >= Number(filters.minPrice));
  }
  if (filters.maxPrice) {
    filtered = filtered.filter((p) => Number(p.price) <= Number(filters.maxPrice));
  }
  if (filters.minRating) {
    filtered = filtered.filter((p) => Number(p.averageRating || 0) >= filters.minRating);
  }
  if (filters.inStock) {
    filtered = filtered.filter((p) => p.stock > 0);
  }
  if (filters.sort === 'priceAsc') {
    filtered = [...filtered].sort((a, b) => Number(a.price) - Number(b.price));
  } else if (filters.sort === 'priceDesc') {
    filtered = [...filtered].sort((a, b) => Number(b.price) - Number(a.price));
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <aside className="space-y-6 lg:col-span-3">
            <Skeleton className="rounded-card h-48 w-full" />
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-3/4" />
          </aside>
          <main className="lg:col-span-9">
            <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <Skeleton key={i} className="rounded-card h-full" />
              ))}
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
      <div className="flex flex-col gap-8 lg:flex-row">
        <aside className="lg:w-72 lg:flex-shrink-0">
          <ProductFilters categories={categories} onChange={setFilters} />
        </aside>
        <main className="flex-1">
          <div className="mb-8 flex items-center justify-between">
            <h1 className="text-text text-3xl font-bold">Products</h1>
            <p className="text-muted">
              {filtered.length} of {products.length} products
            </p>
          </div>
          <ProductsGrid products={filtered} />
        </main>
      </div>
    </div>
  );
}
