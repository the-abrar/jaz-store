import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { CartItemType } from '@/lib/utils';

vi.mock('@/lib/cart-context', () => ({
  useCart: vi.fn(),
}));

import { useCart } from '@/lib/cart-context';

const mockProduct = {
  id: 'p1',
  name: 'Test Product',
  slug: 'test-product',
  price: 1500,
  stock: 10,
  sku: 'TEST-001',
  images: [{ url: '/images/test.png' }],
  variants: [],
  bulkOffers: [],
};

const mockCartItem: CartItemType = {
  id: 'i1',
  productId: 'p1',
  variantId: null,
  variantName: null,
  variantValue: null,
  quantity: 2,
  product: mockProduct,
};

describe('CartDrawer - empty state', () => {
  it('shows empty cart message when no items', () => {
    (useCart as any).mockReturnValue({
      cart: { id: 'c1', items: [] },
      isLoading: false,
      itemCount: 0,
      updateItem: jest.fn(),
      removeItem: jest.fn(),
      clear: jest.fn(),
      mergeGuestCart: jest.fn(),
      subtotal: 0,
      shipping: 350,
      discount: 0,
      total: 350,
    });

    render(<CartDrawer />);

    expect(screen.getByText('Your cart is empty')).toBeInTheDocument();
    expect(screen.getByText('Add some products to get started.')).toBeInTheDocument();
  });

  it('shows product items when cart has items', () => {
    (useCart as any).mockReturnValue({
      cart: { id: 'c1', items: [mockCartItem] },
      isLoading: false,
      itemCount: 2,
      updateItem: jest.fn(),
      removeItem: jest.fn(),
      clear: jest.fn(),
      mergeGuestCart: jest.fn(),
      subtotal: 3000,
      shipping: 350,
      discount: 0,
      total: 3350,
    });

    render(<CartDrawer />);

    expect(screen.getByText('Test Product')).toBeInTheDocument();
    expect(screen.getByText('Rs. 1,500.00')).toBeInTheDocument();
    expect(screen.getByText('Rs. 3,350.00')).toBeInTheDocument();
  });
});
