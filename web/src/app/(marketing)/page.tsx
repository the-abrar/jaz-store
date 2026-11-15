'use client';

import { StaggeredItem } from '@/components/animations/motion-variants';
import { Button } from '@/components/ui/button';
import { ProductImage } from '@/components/ui/image';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { formatPrice } from '@/lib/utils';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';

interface Category {
  id: string;
  name: string;
  slug: string;
  image?: string;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  price: number | string;
  stock: number;
  images: Array<{ url: string }>;
  isFeatured?: boolean;
  seller?: { name: string; sellerProfile?: { storeName: string; slug: string } | null };
}

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let mounted = true;
    Promise.all([apiClient.get('/products?limit=100'), apiClient.get('/categories')])
      .then(([prodsRes, catsRes]) => {
        if (!mounted) return;
        const items = Array.isArray(prodsRes?.items) ? prodsRes.items : [];
        setProducts(items);
        const cats = Array.isArray(catsRes) ? catsRes : [];
        setCategories(cats);
        setLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setError(true);
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const featured = products.filter((p) => p.isFeatured).slice(0, 4);
  const topCategories = (Array.isArray(categories) ? categories : []).slice(0, 6);

  if (loading) {
    return (
      <section className="relative overflow-hidden">
        <div className="bg-surface absolute inset-0 -z-10 [mask-image:radial-gradient(circle,white_40%,black)]"></div>
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:py-32">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div className="space-y-6">
              <Skeleton className="h-10 w-1/3" />
              <Skeleton className="h-14 w-3/4" />
              <Skeleton className="h-8 w-full" />
              <div className="flex gap-4">
                <Skeleton className="h-11 w-24 rounded-full" />
                <Skeleton className="h-11 w-24 rounded-full" />
              </div>
            </div>
            <div className="relative h-[440px]">
              <Skeleton className="rounded-card h-full w-full" />
              <Skeleton className="rounded-b-card absolute bottom-0 left-0 h-24 w-3/4" />
            </div>
          </div>
          <div className="mt-16 grid grid-cols-2 gap-6 md:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <Skeleton key={i} className="rounded-card h-80" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="relative overflow-hidden">
        <div className="bg-surface absolute inset-0 -z-10 [mask-image:radial-gradient(circle,white_40%,black)]"></div>
        <div className="mx-auto flex min-h-[60vh] max-w-7xl items-center justify-center px-4 py-24 sm:px-6 lg:py-32">
          <div className="text-center">
            <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-red-500/10">
              <svg
                className="h-8 w-8 text-red-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.5"
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3Z"
                />
              </svg>
            </div>
            <h2 className="text-text mb-2 text-2xl font-bold">Unable to load products</h2>
            <p className="text-muted mb-6">
              We couldn&apos;t reach the JAz Store API. Please check your connection and try again.
            </p>
            <Button
              onClick={() => window.location.reload()}
              className="rounded-card bg-accent px-7 py-3 text-sm font-semibold text-white"
            >
              Try again
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative overflow-hidden">
      <div className="bg-surface absolute inset-0 -z-10 [mask-image:radial-gradient(circle,white_40%,black)]"></div>
      <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:py-32">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div className="space-y-8">
            <StaggeredItem index={0}>
              <Link
                href="/"
                className="text-accent inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium"
              >
                New collection
              </Link>
            </StaggeredItem>
            <StaggeredItem index={1}>
              <div className="relative inline-block">
                <Image
                  src="/logo/logo.png"
                  alt="JAz Store"
                  width={40}
                  height={40}
                  className="h-10 w-10 rounded-xl border border-white/10 object-contain ring-1 ring-white/10"
                />
                <div className="bg-accent/40 absolute -inset-1 rounded-xl blur-xl" />
              </div>
              <h1 className="text-text mt-6 text-5xl font-black leading-tight tracking-tight md:text-6xl">
                Premium essentials,{' '}
                <span className="from-accent via-accent/80 to-hover clip-text bg-gradient-to-r text-transparent">
                  designed for you
                </span>
              </h1>
            </StaggeredItem>
            <StaggeredItem index={2}>
              <p className="text-muted max-w-md text-lg leading-relaxed">
                Thoughtfully crafted products for buyers and sellers alike. Discover the new
                standard in e-commerce, built on real assets.
              </p>
            </StaggeredItem>
            <StaggeredItem index={3}>
              <div className="flex flex-wrap gap-4">
                <Link
                  href="/products"
                  className="rounded-card bg-accent hover:bg-accent-hover px-7 py-3 text-sm font-semibold text-white transition-colors"
                >
                  Shop all <ArrowRight className="ml-2 size-4" />
                </Link>
                <Link
                  href="/register"
                  className="rounded-card border border-white/10 px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/5"
                >
                  Sell on JAz
                </Link>
              </div>
            </StaggeredItem>
          </div>

          <div className="relative h-[440px]">
            <StaggeredItem index={4} className="relative">
              <div className="bg-accent/20 absolute inset-0 rounded-2xl blur-3xl" />
              <div className="rounded-card relative h-full overflow-hidden border">
                <ProductImage
                  src={featured[0]?.images?.[0]?.url ?? '/images/ACC-CAP-012/CAP1.png'}
                  alt={featured[0]?.name ?? 'Featured'}
                  width={600}
                  height={600}
                  className="h-full w-full object-cover"
                  priority
                />
                <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black/80 to-transparent p-6">
                  <h3 className="text-2xl font-semibold">
                    {featured[0]?.name ?? 'Featured product'}
                  </h3>
                  <p className="text-muted">{formatPrice(featured[0]?.price ?? 0)}</p>
                </div>
              </div>
            </StaggeredItem>
            <StaggeredItem
              index={5}
              className="glass rounded-card absolute bottom-12 right-0 -z-10 w-64 border p-4"
            >
              <p className="text-muted text-sm">Inspired by detail.</p>
            </StaggeredItem>
          </div>
        </div>
      </div>

      {/* Featured products */}
      {featured.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-32">
          <div className="mb-10 flex items-center justify-between">
            <h2 className="text-text text-2xl font-bold">Featured products</h2>
            <Link
              href="/products?featured=true"
              className="text-accent hover:text-accent-hover text-sm font-medium"
            >
              View all
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {featured.map((product) => (
              <div
                key={product.id}
                className="animate-[fadeIn_0.5s_ease-out_forwards] opacity-0"
                style={{ animationDelay: `${featured.indexOf(product) * 0.08}s` }}
              >
                <Link
                  href={`/products/${product.slug}`}
                  className="glass rounded-card hover:border-accent/50 hover:shadow-accent flex h-full flex-col overflow-hidden border transition-all duration-300 hover:-translate-y-[4px]"
                >
                  <div className="relative h-48 overflow-hidden">
                    <ProductImage
                      src={product.images?.[0]?.url ?? '/images/ACC-CAP-012/CAP1.png'}
                      alt={product.name}
                      width={400}
                      height={400}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-grow flex-col p-5">
                    <span className="text-accent mb-2 text-xs font-medium">
                      {product.stock > 0 ? 'In stock' : 'Out of stock'}
                    </span>
                    {product.seller?.name && (
                      <p className="text-muted text-xs">
                        by{' '}
                        {product.seller?.sellerProfile?.slug ? (
                          <Link
                            href={`/stores/${product.seller.sellerProfile.slug}`}
                            className="text-accent hover:text-accent-hover font-medium"
                          >
                            {product.seller.name}
                          </Link>
                        ) : (
                          product.seller.name
                        )}
                      </p>
                    )}
                    <h3 className="text-text font-semibold">{product.name}</h3>
                    <div className="mt-auto flex items-baseline gap-2 pt-4">
                      <span className="text-text text-xl font-bold">
                        {formatPrice(product.price)}
                      </span>
                    </div>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Category cards */}
      {topCategories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-32">
          <div className="mb-10 flex items-center justify-between">
            <h2 className="text-text text-2xl font-bold">Shop by category</h2>
            <Link
              href="/products"
              className="text-accent hover:text-accent-hover text-sm font-medium"
            >
              View all
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
            {topCategories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/categories/${cat.slug}`}
                className="glass rounded-card hover:border-accent/50 hover:shadow-accent group flex h-64 flex-col overflow-hidden border p-0 transition-all duration-300"
              >
                <div className="relative h-40 overflow-hidden">
                  {cat.image ? (
                    <Image
                      src={cat.image}
                      alt={cat.name}
                      width={300}
                      height={160}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                      sizes="(max-width: 768px) 100vw, 25vw"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-white/5">
                      <span className="text-muted text-sm">{cat.name[0]}</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/20" />
                  <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black/80 to-transparent p-4">
                    <h3 className="text-text font-semibold">{cat.name}</h3>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-card bg-surface/40 mx-auto max-w-7xl border px-4 py-24">
        <div className="mb-10 text-center">
          <h2 className="text-text text-2xl font-bold">Ready to start selling?</h2>
          <p className="text-muted mt-2">Join as a seller and list your products in minutes.</p>
        </div>
        <div className="flex flex-col justify-center gap-4 sm:flex-row">
          <Link
            href="/register"
            className="rounded-card bg-accent hover:bg-accent-hover px-8 py-3 text-sm font-semibold text-white transition-colors"
          >
            Open a seller account
          </Link>
        </div>
      </section>
    </section>
  );
}
