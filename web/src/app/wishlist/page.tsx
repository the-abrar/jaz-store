'use client';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { formatPrice } from '@/lib/utils';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Heart, ShoppingBag } from 'lucide-react';

interface WishlistItem {
  id: string;
  product: {
    id: string;
    name: string;
    slug: string;
    price: number | string;
    images: Array<{ url: string }>;
  };
}

export default function WishlistPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Wishlist | JAz Store';
    if (!user) {
      setLoading(false);
      return;
    }
    apiClient
      .get('/wishlist')
      .then((data: any) => {
        setItems(data?.items ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user]);

  const removeItem = async (productId: string) => {
    if (!user) return;
    try {
      await apiClient.delete(`/wishlist/items/${productId}`);
      setItems((prev) => prev.filter((i) => i.product.id !== productId));
    } catch {
      /* ignore */
    }
  };

  const toggleItem = async (productId: string) => {
    const exists = items.some((i) => i.product.id === productId);
    if (exists) {
      await removeItem(productId);
    } else if (user) {
      try {
        await apiClient.post(`/wishlist/items/${productId}`);
        // Item will be fetched on next load
      } catch {
        /* ignore */
      }
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <Skeleton key={i} className="rounded-card h-80" />
          ))}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-center px-4 py-24 text-center sm:px-6 sm:py-32 lg:px-8">
        <div className="mb-4 flex h-48 w-48 items-center justify-center rounded-full bg-white/5">
          <Heart size={32} strokeWidth={2} className="text-muted" />
        </div>
        <h2 className="text-text mb-2 text-2xl font-bold">Wishlist</h2>
        <p className="text-muted mb-6">Sign in to save your favorite items.</p>
        <Link
          href="/login"
          className="bg-accent hover:bg-accent-hover rounded-md px-8 py-3 text-sm font-medium text-white transition-colors"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
      <div className="mb-10 flex items-center justify-between">
        <h1 className="text-text text-3xl font-bold">Wishlist</h1>
        {items.length > 0 && (
          <Button
            onClick={() => {
              window.location.href = '/cart';
            }}
            className="bg-accent hover:bg-accent-hover text-white"
          >
            Move all to cart
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="py-20 text-center">
          <div className="mx-auto mb-4 flex h-48 w-48 items-center justify-center rounded-full bg-white/5">
            <Heart size={32} strokeWidth={2} className="text-muted" />
          </div>
          <h2 className="text-text mb-2 text-xl font-medium">Your wishlist is empty</h2>
          <p className="text-muted mb-6">Heart items you love to save them here.</p>
          <Link
            href="/products"
            className="bg-accent hover:bg-accent-hover rounded-md px-8 py-3 text-sm font-medium text-white transition-colors"
          >
            Browse products
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="glass rounded-card hover:border-accent/50 hover:shadow-accent flex h-full flex-col overflow-hidden border transition-all duration-300"
            >
              <div className="group relative h-48 overflow-hidden">
                <Link href={`/products/${item.product.slug}`} className="block h-full w-full">
                  <img
                    src={item.product.images?.[0]?.url ?? '/images/ACC-CAP-012/CAP1.png'}
                    alt={item.product.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </Link>
                <button
                  onClick={() => toggleItem(item.product.id)}
                  className="hover:bg-accent absolute right-3 top-3 rounded-full bg-black/60 p-1.5 text-white transition-colors"
                  aria-label="Remove from wishlist"
                >
                  <Heart size={20} strokeWidth={2.5} fill="currentColor" />
                </button>
              </div>
              <div className="flex flex-grow flex-col p-5">
                <h3 className="text-text font-medium">{item.product.name}</h3>
                <div className="mt-auto flex items-baseline gap-2 pt-4">
                  <span className="text-text text-xl font-bold">
                    {formatPrice(item.product.price)}
                  </span>
                </div>
              </div>
              <div className="border-t border-white/10 p-4">
                <Link
                  href={`/products/${item.product.slug}`}
                  className="text-accent w-full rounded-md border border-white/10 bg-white/5 px-4 py-2 text-center text-sm font-medium transition-colors hover:bg-white/5"
                >
                  View Product
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
