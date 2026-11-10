'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-provider';
import { apiClient } from '@/lib/api';
import { formatPrice } from '@/lib/utils';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { StaggeredItem } from '@/components/animations/motion-variants';
import Link from 'next/link';

export default function StorePage({ params }: { params: { slug: string } }) {
  const { user } = useAuth();
  const [store, setStore] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = `${store?.storeName || 'Store'} | JAz Store`;
    loadStore();
  }, [params.slug, user]);

  const loadStore = async () => {
    try {
      const [storeRes, productsRes] = await Promise.all([
        apiClient.get(`/seller-profile/slug/${params.slug}`),
        apiClient.get('/products?limit=100'),
      ]);
      setStore(storeRes);
      const allProducts = productsRes?.items || [];
      const storeProducts = allProducts.filter(
        (p: any) => p.sellerId === storeRes?.userId
      );
      setProducts(storeProducts);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout userRole="SELLER">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="rounded-card h-80 w-full" />
          ))}
        </div>
      </DashboardLayout>
    );
  }

  if (!store) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-24 sm:py-32 text-center">
        <h2 className="text-text text-2xl font-bold">Store Not Found</h2>
        <p className="text-muted">The store you're looking for doesn't exist.</p>
        <Link href="/" className="bg-accent hover:bg-accent-hover px-8 py-3 rounded-md text-sm font-medium text-white transition-colors">
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-20 lg:py-24">
      <div className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="relative">
            {store.logoUrl ? (
              <img
                src={store.logoUrl}
                alt={store.storeName}
                className="w-24 h-24 rounded-xl object-cover border border-white/10"
              />
            ) : (
              <div className="w-24 h-24 rounded-xl bg-white/5 flex items-center justify-center">
                <span className="text-muted text-lg">{store.storeName?.[0]}</span>
              </div>
            )}
          </div>
          <div>
            <h1 className="text-text text-3xl font-bold">{store.storeName}</h1>
            <p className="text-muted">{store.description || 'No description available.'}</p>
          </div>
        </div>
        {user && user.role === 'ADMIN' && (
          <Link
            href={`/seller-profile/${store.id}/review`}
            className="bg-accent hover:bg-accent-hover px-8 py-3 rounded-md text-sm font-medium text-white"
          >
            Manage Seller
          </Link>
        )}
      </div>

      <div className="mb-8 flex items-center justify-between">
        <h2 className="text-text text-2xl font-bold">Products</h2>
        <p className="text-muted">{products.length} product{products.length !== 1 ? 's' : ''}</p>
      </div>

      {products.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-muted">This store doesn't have any products yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
          {products.map((product, idx) => (
            <StaggeredItem key={product.id} index={idx}>
              <Link
                href={`/products/${product.slug}`}
                className="glass rounded-card border overflow-hidden flex flex-col h-full transition-all duration-300 hover:border-accent/50 hover:shadow-accent"
              >
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={product.images?.[0]?.url || '/images/ACC-CAP-012/CAP1.png'}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 flex flex-col flex-grow">
                  <span className="text-xs font-medium text-accent">
                    {product.stock > 0 ? 'In stock' : 'Out of stock'}
                  </span>
                  <h3 className="font-semibold text-text">{product.name}</h3>
                  <div className="mt-auto flex items-baseline gap-2 pt-4">
                    <span className="text-xl font-bold text-text">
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