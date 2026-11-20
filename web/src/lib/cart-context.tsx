'use client';

import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { CartItemType, CartType, formatPrice } from '@/lib/utils';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';

interface CartContextType {
  cart: CartType | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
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
  const [error, setError] = useState<string | null>(null);

  const emptyProduct = {
    id: '',
    name: 'Product',
    slug: '',
    price: 0,
    stock: 0,
    sku: '',
    images: [],
    variants: [],
    bulkOffers: [],
  };

  const buildGuestCart = useCallback(async () => {
    try {
      const items = getGuestCart();
      let products: any[] = [];
      try {
        const res = await apiClient.get('/products?limit=100');
        const data = res?.data?.items ?? res?.items ?? res ?? [];
        products = Array.isArray(data) ? data : [];
      } catch {
        products = [];
      }
      const byId = new Map(products.map((p) => [p.id, p]));
      const cartItems = items.map((item) => {
        const product = byId.get(item.productId) ?? emptyProduct;
        return {
          id: `guest-${item.productId}-${item.variantId ?? '-'}`,
          productId: item.productId,
          variantId: item.variantId ?? null,
          variantName: item.variantName ?? null,
          variantValue: item.variantValue ?? null,
          quantity: item.quantity,
          product: product as any,
        };
      });
      setCart({ id: 'guest', items: cartItems });
    } catch {
      setCart({ id: 'guest', items: [] });
    }
  }, []);

  const fetchCart = useCallback(async () => {
    try {
      if (accessToken) {
        const data = await apiClient.get('/cart');
        setCart(data);
      } else {
        await buildGuestCart();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load cart');
      setCart(null);
    } finally {
      setIsLoading(false);
    }
  }, [accessToken, buildGuestCart]);
  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  useEffect(() => {
    const onCartCleared = () => {
      fetchCart();
    };
    window.addEventListener('cart-cleared', onCartCleared);
    return () => {
      window.removeEventListener('cart-cleared', onCartCleared);
    };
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
        await buildGuestCart();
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
        await buildGuestCart();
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
        await buildGuestCart();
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
      await buildGuestCart();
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
    error,
    refetch: fetchCart,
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
