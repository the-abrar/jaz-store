'use client';

import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { NoIndex } from '@/components/ui/no-index';
import { Skeleton } from '@/components/ui/skeleton';
import { PriceDisplay } from '@/components/ui/price-display';
import { useCart } from '@/lib/cart-context';
import { useEffect } from 'react';

export default function CartPage() {
  const {
    cart,
    isLoading,
    error,
    refetch,
    itemCount,
    updateItem,
    removeItem,
    clear,
    subtotal,
    shipping,
    total,
  } = useCart();

  useEffect(() => {
    document.title = 'Cart | JAz Store';
  }, []);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-16 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <Skeleton className="rounded-card h-96 w-full" />
            <Skeleton className="rounded-card h-96 w-full" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="rounded-card h-48 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-24">
        <ErrorState
          title="Could not load cart"
          description={error}
          retry={refetch}
          retryLabel="Retry"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
      <NoIndex />
      <div className="mb-10 flex items-center justify-between">
        <h1 className="text-text text-3xl font-bold">Shopping Cart ({itemCount})</h1>
      </div>

      {!cart || cart.items.length === 0 ? (
        <div className="py-20 text-center">
          <div className="mx-auto mb-4 flex h-48 w-48 items-center justify-center rounded-full bg-white/5">
            <svg
              className="text-muted h-20 w-20"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
              />
            </svg>
          </div>
          <h2 className="text-text mb-2 text-xl font-medium">Your cart is empty</h2>
          <p className="text-muted mb-6">Look like you haven't added anything to your cart yet.</p>
        </div>
      ) : (
        <div className="grid gap-16 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <h2 className="text-text mb-2 text-lg font-semibold">Items</h2>
              <div className="space-y-4">
                {cart.items.map((item, index) => (
                  <div
                    key={item.id || `${item.productId || 'item'}-${item.variantId ?? 'default'}-${index}`}
                    className="flex gap-4"
                  >
                  <div className="relative h-24 w-24 flex-shrink-0 overflow-hidden rounded-lg border border-white/10 bg-white/5">
                    <img
                      src={item.product.images?.[0]?.url ?? '/images/ACC-CAP-012/CAP1.png'}
                      alt={item.product.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-text font-medium">{item.product.name}</h3>
                    {item.variantValue && (
                      <p className="text-muted text-xs">
                        {item.variantName}: {item.variantValue}
                      </p>
                    )}
                    <p className="text-text mt-1 font-semibold">
                      <PriceDisplay amount={item.product.price} />
                    </p>
                  </div>
                  <div className="flex items-end gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateItem(item.id, Math.max(1, item.quantity - 1))}
                        className="text-muted rounded-md border border-white/10 bg-white/5 p-1 transition-colors hover:text-white"
                      >
                        <svg
                          className="h-4 w-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M20 12H4"
                          />
                        </svg>
                      </button>
                      <span className="text-text text-xs font-medium">{item.quantity}</span>
                      <button
                        onClick={() => updateItem(item.id, item.quantity + 1)}
                        className="text-muted rounded-md border border-white/10 bg-white/5 p-1 transition-colors hover:text-white"
                      >
                        <svg
                          className="h-4 w-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M4 4l16 16"
                          />
                        </svg>
                      </button>
                    </div>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="ml-2 rounded-md p-1 text-red-400 transition-colors hover:bg-red-500/10"
                      aria-label="Remove item"
                    >
                      <svg
                        className="h-4 w-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-card border border-white/10 bg-white/5 p-6">
              <div className="space-y-4">
                <div className="text-text flex justify-between">
                  <span className="text-muted">Subtotal</span>
                  <span><PriceDisplay amount={subtotal} /></span>
                </div>
                {shipping > 0 ? (
                  <div className="text-text flex justify-between">
                    <span className="text-muted">Shipping</span>
                    <span><PriceDisplay amount={shipping} /></span>
                  </div>
                ) : (
                  <div className="text-text flex justify-between">
                    <span className="text-muted text-emerald-400">Free Shipping</span>
                    <span className="text-emerald-400"><PriceDisplay amount={0} /></span>
                  </div>
                )}
                <div className="text-accent flex justify-between border-t border-white/10 pt-4 font-bold">
                  <span>Total</span>
                  <span><PriceDisplay amount={total} /></span>
                </div>
              </div>

              <Button
                onClick={() => {
                  window.location.href = '/checkout';
                }}
                className="bg-accent hover:bg-accent-hover mt-6 w-full text-white"
              >
                Proceed to Checkout
              </Button>

              <button
                onClick={() => clear()}
                className="text-muted mt-3 w-full rounded-md border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium transition-colors hover:text-white"
              >
                Clear Cart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
