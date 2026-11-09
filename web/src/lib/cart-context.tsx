'use client';

import { apiClient } from '@/lib/api';
import { CartItemType, CartType, formatPrice } from '@/lib/utils';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';

interface CartContextType {
  cart: CartType | null;
  isLoading: boolean;
  itemCount: number;
  addItem: (
    productId: string,
    quantity?: number,
    variantId?: string,
    variantName?: string,
    variantValue?: string,
  ) => Promise<void>;
  updateItem: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  clear: () => Promise<void>;
  mergeGuestCart: (
    items: Array<{
      productId: string;
      quantity: number;
      variantId?: string;
      variantName?: string;
      variantValue?: string;
    }>,
  ) => Promise<void>;
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
}

const CartContext = createContext<CartContextType | null>(null);

const SHIPPING_THRESHOLD = 10000;
const SHIPPING_FLAT = 350;

function calculateShipping(subtotal: number): number {
  return subtotal >= SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartType | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchCart = useCallback(async () => {
    try {
      const data = await apiClient.get('/cart');
      setCart(data);
    } catch {
      setCart(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const itemCount = cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
  const subtotal =
    cart?.items.reduce((sum, item) => sum + Number(item.product.price) * item.quantity, 0) ?? 0;
  const shipping = calculateShipping(subtotal);
  const discount = 0;
  const total = subtotal + shipping - discount;

  const addItem = useCallback(
    async (
      productId: string,
      quantity = 1,
      variantId?: string,
      variantName?: string,
      variantValue?: string,
    ) => {
      await apiClient.post('/cart/items', {
        productId,
        quantity,
        variantId,
        variantName,
        variantValue,
      });
      await fetchCart();
    },
    [fetchCart],
  );

  const updateItem = useCallback(
    async (itemId: string, quantity: number) => {
      await apiClient.patch(`/cart/items/${itemId}`, { quantity });
      await fetchCart();
    },
    [fetchCart],
  );

  const removeItem = useCallback(
    async (itemId: string) => {
      await apiClient.delete(`/cart/items/${itemId}`);
      await fetchCart();
    },
    [fetchCart],
  );

  const clear = useCallback(async () => {
    await apiClient.delete('/cart');
    await fetchCart();
  }, [fetchCart]);

  const mergeGuestCart = useCallback(
    async (
      items: Array<{
        productId: string;
        quantity: number;
        variantId?: string;
        variantName?: string;
        variantValue?: string;
      }>,
    ) => {
      await apiClient.post('/cart/merge', { items });
      await fetchCart();
    },
    [fetchCart],
  );

  const value: CartContextType = {
    cart,
    isLoading,
    itemCount,
    addItem,
    updateItem,
    removeItem,
    clear,
    mergeGuestCart,
    subtotal,
    shipping,
    discount,
    total,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
