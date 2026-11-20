import { StaggeredItem } from '@/components/animations/motion-variants';
import { HeroCarousel } from '@/components/hero/HeroCarousel';
import { ProductCard } from '@/components/products/ProductCard';
import { RecentlyViewed } from '@/components/products/RecentlyViewed';
import Image from 'next/image';
import Link from 'next/link';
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
  category: { name: string } | null;
  seller?: { name: string; sellerProfile?: { storeName: string; slug: string } | null };
  averageRating?: number;
  reviewCount?: number;
}

const API_URL = (process.env.API_URL || 'http://localhost:4000').replace(/\/+$/, '');

async function fetchJson(path: string, init: RequestInit = {}): Promise<any> {
  try {
    const res = await fetch(`${API_URL}${path}`, {
      ...init,
      next: { revalidate: 60 },
      headers: { 'Content-Type': 'application/json', ...(init.headers as Record<string, string>) },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export default async function HomePage() {
  const [featuredRes, categoriesRes] = await Promise.all([
    fetchJson('/products?featured=true&limit=20'),
    fetchJson('/categories'),
  ]);

  const featuredRaw = featuredRes?.data?.items ?? featuredRes?.items ?? featuredRes ?? [];
  const featured: Product[] = Array.isArray(featuredRaw) ? featuredRaw : [];
  const categoriesRaw = categoriesRes?.data ?? categoriesRes ?? [];
  const categories: Category[] = Array.isArray(categoriesRaw) ? categoriesRaw : [];

  const topCategories = categories.slice(0, 6);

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
                Premium essentials, <span className="text-gradient">designed for you</span>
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
            <HeroCarousel products={featured} />
          </div>
        </div>
      </div>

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
              <div key={product.id}>
                <ProductCard
                  product={{
                    id: product.id,
                    name: product.name,
                    slug: product.slug,
                    category: product.category ?? null,
                    price: product.price,
                    stock: product.stock,
                    images: product.images,
                    isFeatured: product.isFeatured,
                    seller: {
                      name: product.seller?.name ?? '',
                      sellerProfile: product.seller?.sellerProfile ?? null,
                    },
                  }}
                  priority={featured.indexOf(product) < 4}
                />
              </div>
            ))}
          </div>
        </section>
      )}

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

      <RecentlyViewed />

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
