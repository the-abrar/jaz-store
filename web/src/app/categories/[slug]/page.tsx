'use client';

import { ProductsGrid } from '@/components/products/ProductCard';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';

interface Category {
  id: string;
  name: string;
  slug: string;
  image?: string;
}

export default function CategoryPage() {
  const { slug } = useParams();
  const [category, setCategory] = useState<Category | null>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([apiClient.get('/categories'), apiClient.get('/products?limit=100')])
      .then(([catsRes, prodsRes]) => {
        if (!mounted) return;
        const cats = Array.isArray(catsRes) ? catsRes : [];
        const cat = cats.find((c: Category) => c.slug === slug);
        setCategory(cat ?? null);
        const items = Array.isArray(prodsRes?.items) ? prodsRes.items : [];
        setProducts(
          cat ? items.filter((p: { categoryId?: string }) => p.categoryId === cat.id) : [],
        );
        setLoading(false);
      })
      .catch(() => setLoading(false));
    return () => {
      mounted = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <h2 className="text-text mb-8 text-3xl font-bold">
          <Skeleton className="h-12 w-48" />
        </h2>
        <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <Skeleton key={i} className="rounded-card h-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!category) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-24 text-center">
        <h2 className="text-text text-2xl font-bold">Category not found</h2>
        <Link
          href="/products"
          className="text-accent hover:text-accent-hover mt-4 inline-flex items-center gap-2 font-medium"
        >
          Browse products <ArrowRight size={16} strokeWidth={2} />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-text text-4xl font-bold tracking-tight">{category.name}</h1>
          <p className="text-muted mt-2">{products.length} products</p>
        </div>
        {category.image && (
          <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-full border bg-white/5">
            <Image
              src={category.image}
              alt={category.name}
              width={96}
              height={96}
              className="h-full w-full object-cover"
              loading="lazy"
              sizes="96px"
            />
          </div>
        )}
      </div>
      <ProductsGrid products={products} />
    </div>
  );
}
