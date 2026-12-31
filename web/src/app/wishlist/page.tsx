'use client';

import { ProductCard } from '@/components/products/ProductCard';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient, asArray } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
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
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Wishlist | JAz Store';
    if (!user) {
      setLoading(false);
      return;
    }
    loadWishlist();
  }, [user]);

  const loadWishlist = async () => {
    setError(null);
    try {
      const data = await apiClient.get<{ items: WishlistItem[] }>('/wishlist');
      setItems(asArray(data?.items));
    } catch (err: any) {
      setError(err.message || 'Failed to load wishlist');
    } finally {
      setLoading(false);
    }
  };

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
        {!error && items.length > 0 && (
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

      {error && (
        <ErrorState
          title="Could not load wishlist"
          description={error}
          retry={loadWishlist}
          retryLabel="Retry"
        />
      )}

      {!error && items.length === 0 ? (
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
          {items.map((item, index) => (
            <div key={item.id || `${item.product?.id || 'wish'}-${index}`}>
              <ProductCard
                product={{
                  id: item.product.id,
                  name: item.product.name,
                  slug: item.product.slug,
                  category: null,
                  price: item.product.price,
                  stock: 1,
                  images: item.product.images,
                }}
                wishlistEnabled
                wishlisted={true}
                onToggleWishlist={removeItem}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
