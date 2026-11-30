'use client';

import { ErrorState } from '@/components/ui/error-state';
import NotFound from '@/app/not-found';
import { ProductsGrid } from '@/components/products/ProductCard';
import { Skeleton } from '@/components/ui/skeleton';
import { categoriesApi, productsApi, type Category, type Product } from '@/lib/api';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

const PAGE_LIMIT = 20;

function FilterPills({ categories, currentSlug }: { categories: Category[]; currentSlug: string | null }) {
  const others = categories.filter((c) => c.slug !== currentSlug);
  if (others.length === 0) return null;
  return (
    <div className="mb-6 flex flex-wrap gap-2">
      <span className="text-muted text-xs font-medium">Also in:</span>
      {others.map((cat) => (
        <Link
          key={cat.slug}
          href={`/categories/${cat.slug}`}
          className="rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:text-white hover:border-accent/50"
          prefetch={true}
        >
          {cat.name}
        </Link>
      ))}
    </div>
  );
}

function PriceInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-muted text-xs font-medium">{label}</label>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-20 rounded-md border border-white/10 bg-white/5 px-2 py-2 text-sm text-white focus:border-accent focus:ring-accent outline-none"
      />
    </div>
  );
}

export default function CategoryPage() {
  const { slug } = useParams();
  const [category, setCategory] = useState<Category | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<'newest' | 'priceAsc' | 'priceDesc'>('newest');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFoundPage, setNotFoundPage] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setError(null);
      setLoading(true);
      try {
        const [cat, allCats] = await Promise.all([
          categoriesApi.get(String(slug ?? '')).catch(() => null),
          categoriesApi.list().catch(() => []),
        ]);
        if (cancelled) return;
        if (!cat) {
          setNotFoundPage(true);
          setLoading(false);
          return;
        }
        setCategory(cat);
        setCategories(Array.isArray(allCats) ? allCats : []);
        await loadProducts();
      } catch (err: any) {
        if (cancelled) return;
        setError(err.message || 'Failed to load category');
        setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const loadProducts = async () => {
    if (!category) return;
    try {
      const res = await productsApi.list({
        category: category.id,
        page,
        limit: PAGE_LIMIT,
        sort,
        minPrice: minPrice || undefined,
        maxPrice: maxPrice || undefined,
      });
      setProducts(res.items ?? []);
      setTotal(res.total ?? 0);
      setPages(res.pages ?? 1);
      if (page > res.pages && res.pages > 0) setPage(res.pages);
      setLoading(false);
    } catch (err: any) {
      setError(err.message || 'Failed to load products');
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <h2 className="text-text mb-8 text-3xl font-bold"><Skeleton className="h-12 w-48" /></h2>
        <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <Skeleton key={i} className="rounded-card h-full" />
          ))}
        </div>
      </div>
    );
  }

  if (notFoundPage || !category) {
    return <NotFound />;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-24 text-center">
        <ErrorState title="Could not load category" description={error} retry={loadProducts} retryLabel="Retry" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-24">
      <nav className="mb-6 text-sm text-muted flex items-center gap-2">
        <Link href="/" className="hover:text-accent-hover transition-colors">
          Home
        </Link>
        <span className="text-accent/50">{'>'}</span>
        <Link href="/products" className="hover:text-accent-hover transition-colors">
          Categories
        </Link>
        <span className="text-accent/50">{'>'}</span>
        <span className="text-text font-medium">{category.name}</span>
      </nav>

      <div className="mb-8 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
        <div>
          <h1 className="text-text text-4xl font-bold tracking-tight">{category.name}</h1>
          <p className="text-muted">{total} product{total !== 1 ? 's' : ''}</p>
        </div>
      </div>

      <FilterPills categories={categories} currentSlug={category.slug} />

      <div className="mb-6 flex flex-wrap gap-4 items-center">
        <div className="flex gap-2 rounded-md border border-white/10 bg-white/5 p-1">
          {SORT_OPTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                setSort(s.id as 'newest' | 'priceAsc' | 'priceDesc');
                setPage(1);
              }}
              className={buttonClass(sort, s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2 rounded-md border border-white/10 bg-white/5 p-1 ml-2">
          <PriceInput
            label="Min"
            value={minPrice}
            onChange={(v) => {
              setMinPrice(v);
              setPage(1);
            }}
          />
          <PriceInput
            label="Max"
            value={maxPrice}
            onChange={(v) => {
              setMaxPrice(v);
              setPage(1);
            }}
          />
        </div>
      </div>

      {products.length === 0 ? (
        <div className="py-20 text-center">
          <div className="mx-auto mb-4 flex h-48 w-48 items-center justify-center rounded-full bg-white/5">
            <span className="text-muted">🔎</span>
          </div>
          <h2 className="text-text mb-2 text-xl font-medium">No products in this category</h2>
          <p className="text-muted mb-6">Try another category or clear the price filter.</p>
        </div>
      ) : (
        <>
          <ProductsGrid
            products={products.map((p) => ({ ...p, category: p.category ?? null }))}
          />
          {pages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className={page <= 1 ? 'text-muted border border-white/10 bg-white/5' : 'bg-accent text-white hover:bg-accent-hover rounded-md px-4 py-2 text-sm'}
              >
                Prev
              </button>
              <span className="text-muted text-sm">Page {page} of {pages}</span>
              <button
                disabled={page >= pages}
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                className={page >= pages ? 'text-muted border border-white/10 bg-white/5' : 'bg-accent text-white hover:bg-accent-hover rounded-md px-4 py-2 text-sm'}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

const SORT_OPTIONS = [
  { id: 'newest', label: 'Newest' },
  { id: 'priceAsc', label: 'Price low to high' },
  { id: 'priceDesc', label: 'Price high to low' },
];

function buttonClass(sort: 'newest' | 'priceAsc' | 'priceDesc', id: string) {
  return `rounded-md text-xs font-medium px-3 py-1.5 transition-colors ${
    sort === id ? 'bg-accent text-white' : 'text-muted hover:text-white hover:bg-white/10'
  }`;
}
