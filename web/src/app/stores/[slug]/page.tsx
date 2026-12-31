import { ProductCard } from '@/components/products/ProductCard';
import { apiClient } from '@/lib/api';
import { baseMetadata, getSiteUrl, isStaging } from '@/lib/metadata';
import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';

interface StorePageProps {
  params: { slug: string };
}

interface StoreProfile {
  id: string;
  userId: string;
  storeName: string;
  slug: string;
  description?: string | null;
  logoUrl?: string | null;
  status: string;
}

interface StoreProduct {
  id: string;
  name: string;
  slug: string;
  price: number | string;
  stock: number;
  isFeatured?: boolean;
  averageRating?: number | null;
  reviewCount?: number | null;
  images?: Array<{ url: string }>;
  category?: { name: string } | null;
  seller?: { name: string; sellerProfile?: { storeName: string; slug: string } | null };
}

export async function generateMetadata({ params }: StorePageProps): Promise<Metadata> {
  let store: StoreProfile | null = null;
  try {
    store = await apiClient.get<StoreProfile>(`/seller-profile/slug/${params.slug}`);
  } catch {
    /* not found */
  }

  if (!store || store.status !== 'APPROVED') {
    return baseMetadata({
      title: 'Store not found',
      description: 'The requested store could not be found.',
      noindex: true,
    });
  }

  const description =
    store.description || `Shop products from ${store.storeName} on JAz Store Sri Lanka.`;
  return baseMetadata({
    title: store.storeName,
    description,
    openGraphImage: store.logoUrl || undefined,
    canonical: `${getSiteUrl()}/stores/${store.slug}`,
    noindex: isStaging(),
  });
}

export default async function StorePage({ params }: StorePageProps) {
  let store: StoreProfile | null = null;
  try {
    store = await apiClient.get<StoreProfile>(`/seller-profile/slug/${params.slug}`);
  } catch {
    notFound();
  }

  if (!store || store.status !== 'APPROVED') {
    notFound();
  }

  let products: StoreProduct[] = [];
  try {
    const res = await apiClient.get<{ items?: StoreProduct[] } | StoreProduct[]>(
      `/products?seller=${encodeURIComponent(store.userId)}&limit=24`,
    );
    products = Array.isArray(res) ? res : Array.isArray(res?.items) ? res.items : [];
  } catch {
    products = [];
  }

  const rated = products.filter((p) => typeof p.averageRating === 'number' && (p.reviewCount ?? 0) > 0);
  const averageRating =
    rated.length > 0
      ? rated.reduce((sum, p) => sum + Number(p.averageRating || 0), 0) / rated.length
      : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
      <div className="mb-10 flex flex-col gap-6 border-b border-white/10 pb-8 sm:flex-row sm:items-center">
        {store.logoUrl ? (
          <Image
            src={store.logoUrl}
            alt={store.storeName}
            width={96}
            height={96}
            className="h-24 w-24 rounded-2xl border border-white/10 object-cover"
          />
        ) : (
          <div className="flex h-24 w-24 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
            <span className="text-muted text-2xl font-bold">{store.storeName?.[0] || 'S'}</span>
          </div>
        )}
        <div className="space-y-2">
          <p className="text-accent text-xs font-semibold uppercase tracking-wider">Store</p>
          <h1 className="text-text text-3xl font-bold tracking-tight md:text-4xl">
            {store.storeName}
          </h1>
          {store.description && <p className="text-muted max-w-2xl">{store.description}</p>}
          <div className="text-muted flex flex-wrap items-center gap-3 text-sm">
            <span>
              {products.length} product{products.length !== 1 ? 's' : ''}
            </span>
            {averageRating !== null && (
              <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-0.5">
                <span className="text-accent">★</span>
                {averageRating.toFixed(1)} average rating
              </span>
            )}
          </div>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="rounded-card border border-white/10 bg-white/5 py-20 text-center">
          <p className="text-muted">This store doesn&apos;t have any products yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
          {products.map((product, index) => (
            <ProductCard
              key={product.id}
              product={{
                id: product.id,
                name: product.name,
                slug: product.slug,
                category: product.category ?? null,
                price: product.price,
                stock: product.stock,
                images: product.images,
                isFeatured: product.isFeatured,
                seller: product.seller,
              }}
              priority={index < 4}
            />
          ))}
        </div>
      )}
    </div>
  );
}

