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

export default function StorePage({ params }: { params: { slug: string } }) {
  const [store, setStore] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = `${store?.storeName || 'Store'} | JAz Store`;
    loadStore();
  }, [params.slug]);

  const loadStore = async () => {
    setError(null);
    try {
      const storeRes = await apiClient.get(`/seller-profile/slug/${params.slug}`);
      setStore(storeRes);
      const productsRes = await apiClient.get(`/products?sellerId=${storeRes.userId}&limit=50`);
      setProducts(productsRes?.items || []);
    } catch (e: any) {
      setError(e.message || 'Failed to load store');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="rounded-card h-80 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center sm:px-6 sm:py-32 lg:px-8">
        <h2 className="text-text text-2xl font-bold">Unable to load store</h2>
        <p className="text-muted">{error}</p>
        <Button onClick={loadStore} className="bg-accent hover:bg-accent-hover">
          Retry
        </Button>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center sm:px-6 sm:py-32 lg:px-8">
        <h2 className="text-text text-2xl font-bold">Store Not Found</h2>
        <p className="text-muted">The store you're looking for doesn't exist.</p>
        <Link
          href="/"
          className="bg-accent hover:bg-accent-hover rounded-md px-8 py-3 text-sm font-medium text-white transition-colors"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
      <div className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="relative">
            {store.logoUrl ? (
              <Image
                src={store.logoUrl}
                alt={store.storeName}
                width={96}
                height={96}
                className="h-24 w-24 rounded-xl border border-white/10 object-cover"
                loading="lazy"
                sizes="96px"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-xl bg-white/5">
                <span className="text-muted text-lg">{store.storeName?.[0]}</span>
              </div>
            )}
          </div>
          <div>
            <h1 className="text-text text-3xl font-bold">{store.storeName}</h1>
            <p className="text-muted">{store.description || 'No description available.'}</p>
          </div>
        </div>
      </div>

      <div className="mb-8 flex items-center justify-between">
        <h2 className="text-text text-2xl font-bold">Products</h2>
        <p className="text-muted">
          {products.length} product{products.length !== 1 ? 's' : ''}
        </p>
      </div>

      {products.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-muted">This store doesn't have any products yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((product, idx) => (
            <StaggeredItem key={product.id} index={idx}>
              <Link
                href={`/products/${product.slug}`}
                className="glass rounded-card hover:border-accent/50 hover:shadow-accent flex h-full flex-col overflow-hidden border transition-all duration-300"
              >
                <div className="relative h-48 overflow-hidden">
                  <ProductImage
                    src={product.images?.[0]?.url || '/images/ACC-CAP-012/CAP1.png'}
                    alt={product.name}
                    width={400}
                    height={400}
                    className="h-full w-full"
                  />
                </div>
                <div className="flex flex-grow flex-col p-4">
                  <span className="text-accent text-xs font-medium">
                    {product.stock > 0 ? 'In stock' : 'Out of stock'}
                  </span>
                  <h3 className="text-text font-semibold">{product.name}</h3>
                  <div className="mt-auto flex items-baseline gap-2 pt-4">
                    <span className="text-text text-xl font-bold">
                      {formatPrice(product.price)}
                    </span>
                  </div>
                </div>
              </Link>
            </StaggeredItem>
          ))}
        </div>
      )}
    </div>
  );
}
