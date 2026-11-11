'use client';

import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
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
const GUEST_CART_KEY = 'jaz_guest_cart';

function calculateShipping(subtotal: number): number {
  return subtotal >= SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT;
}

function getGuestCart(): Array<{
  productId: string;
  quantity: number;
  variantId?: string;
  variantName?: string;
  variantValue?: string;
}> {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setGuestCart(
  items: Array<{
    productId: string;
    quantity: number;
    variantId?: string;
    variantName?: string;
    variantValue?: string;
  }>,
): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    /* ignore */
  }
}

function clearGuestCart(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(GUEST_CART_KEY);
  } catch {
    /* ignore */
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { accessToken } = useAuth();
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

  const isAuthenticated = Boolean(accessToken);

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
      if (!isAuthenticated) {
        const existing = getGuestCart();
        const idx = existing.findIndex(
          (i) => i.productId === productId && i.variantId === (variantId ?? null),
        );
        if (idx >= 0) {
          existing[idx].quantity += quantity;
        } else {
          existing.push({ productId, quantity, variantId, variantName, variantValue });
        }
        setGuestCart(existing);
        return;
      }
      await apiClient.post('/cart/items', {
        productId,
        quantity,
        variantId,
        variantName,
        variantValue,
      });
      await fetchCart();
    },
    [fetchCart, isAuthenticated],
  );

  const updateItem = useCallback(
    async (itemId: string, quantity: number) => {
      if (!isAuthenticated) {
        const existing = getGuestCart();
        const item = existing.find((i) => i.productId === itemId);
        if (item) {
          item.quantity = quantity;
          setGuestCart(existing);
        }
        return;
      }
      await apiClient.patch(`/cart/items/${itemId}`, { quantity });
      await fetchCart();
    },
    [fetchCart, isAuthenticated],
  );

  const removeItem = useCallback(
    async (itemId: string) => {
      if (!isAuthenticated) {
        const existing = getGuestCart().filter((i) => i.productId !== itemId);
        setGuestCart(existing);
        return;
      }
      await apiClient.delete(`/cart/items/${itemId}`);
      await fetchCart();
    },
    [fetchCart, isAuthenticated],
  );

  const clear = useCallback(async () => {
    if (!isAuthenticated) {
      clearGuestCart();
      return;
    }
    await apiClient.delete('/cart');
    await fetchCart();
  }, [fetchCart, isAuthenticated]);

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
      clearGuestCart();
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
