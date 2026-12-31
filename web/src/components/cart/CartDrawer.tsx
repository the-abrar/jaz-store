'use client';

import { Button } from '@/components/ui/button';
import { PriceDisplay } from '@/components/ui/price-display';
import { useCart } from '@/lib/cart-context';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, ShoppingBag, X } from 'lucide-react';

export function CartDrawer({ onClose }: { onClose?: () => void } = {}) {
  const { cart, isLoading, itemCount, updateItem, removeItem, clear, subtotal, shipping, total } =
    useCart();

  const close = () => {
    onClose?.();
    window.dispatchEvent(new CustomEvent('close-cart'));
  };

  useEffect(() => {
    document.body.style.overflow = isLoading || cart ? 'hidden' : '';
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [isLoading, cart]);

  if (!cart) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
        onClick={close}
      />
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="glass-strong shadow-card fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-white/10"
      >
        <div className="flex items-center justify-between p-6">
          <h2 className="text-text text-xl font-bold">Shopping Cart</h2>
          <button
            onClick={close}
            className="text-muted rounded-full p-1.5 transition-colors hover:text-white"
            aria-label="Close cart"
          >
            <X size={20} strokeWidth={2.5} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="rounded-card animate-pulseSoft h-48 bg-white/5" />
          ) : cart.items.length === 0 ? (
            <div className="py-12 text-center">
              <ShoppingBag size={48} strokeWidth={2} className="text-muted mx-auto mb-4" />
              <p className="text-text text-lg font-medium">Your cart is empty</p>
              <p className="text-muted mt-2 text-sm">Add some products to get started.</p>
            </div>
          ) : (
            <>
              <div className="space-y-4">
                {cart.items.map((item, index) => (
                  <div
                    key={item.id || `${item.productId || 'item'}-${item.variantId ?? 'default'}-${index}`}
                    className="flex items-center gap-4"
                  >
                    <div className="relative h-20 w-20 overflow-hidden rounded-lg border border-white/10 bg-white/5">
                      <Image
                        src={item.product.images?.[0]?.url ?? '/images/ACC-CAP-012/CAP1.png'}
                        alt={item.product.name}
                        width={80}
                        height={80}
                        className="h-full w-full object-cover"
                        loading="lazy"
                        sizes="80px"
                      />
                    </div>
                    <div className="flex-1">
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
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateItem(item.id, Math.max(1, item.quantity - 1))}
                        aria-label="Decrease quantity"
                        className="text-muted rounded-md border border-white/10 bg-white/5 p-1.5 transition-colors hover:text-white"
                      >
                        <ChevronRight size={16} strokeWidth={2.5} rotate={180} />
                      </button>
                      <span className="text-text text-xs">{item.quantity}</span>
                      <button
                        onClick={() => updateItem(item.id, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="text-muted rounded-md border border-white/10 bg-white/5 p-1.5 transition-colors hover:text-white"
                      >
                        <ChevronRight size={16} strokeWidth={2.5} />
                      </button>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="rounded-md p-1.5 text-red-400 transition-colors hover:bg-red-500/10"
                        aria-label="Remove item"
                      >
                        <X size={16} strokeWidth={2.5} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 space-y-3 border-t border-white/10 pt-6">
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
                <div className="text-accent flex justify-between font-bold">
                  <span>Total</span>
                  <span><PriceDisplay amount={total} /></span>
                </div>
              </div>

              <Button
                onClick={() => {
                  window.location.href = '/checkout';
                }}
                className="bg-accent hover:bg-accent-hover w-full text-white"
              >
                Proceed to Checkout
              </Button>
            </>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
