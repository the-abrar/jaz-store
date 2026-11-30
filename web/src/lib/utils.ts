import type { HTMLAttributes } from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatPrice(value: number | string, currency: 'LKR' | 'USD' = 'LKR'): string {
  const num = Number(value);
  const usdRate = Number(process.env.NEXT_PUBLIC_USD_RATE) || 300;
  const amount = currency === 'USD' ? num / usdRate : num;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  const prefix = currency === 'USD' ? 'approx $' : 'Rs. ';
  return `${prefix}${formatted}`;
}

export function convertPrice(amountLkr: number | string, toCurrency: 'LKR' | 'USD'): number {
  const num = Number(amountLkr);
  if (toCurrency === 'LKR') return num;
  const usdRate = Number(process.env.NEXT_PUBLIC_USD_RATE) || 300;
  return num / usdRate;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-');
}

/**
 * Resolve a product's primary image URL from the common shapes returned by the
 * API and the assistant. Returns null when no image is available so callers can
 * render a placeholder instead of passing an empty string to <Image>.
 */
export function resolveImage(
  p: {
    images?: Array<{ url: string } | null> | null;
    image?: string | null;
    thumbnail?: string | null;
  } | null | undefined,
): string | null {
  if (!p) return null;
  return p.images?.[0]?.url ?? p.image ?? p.thumbnail ?? null;
}

export type SafeHtmlProps<T extends HTMLElement> = Omit<
  HTMLAttributes<T>,
  | 'onAnimationStart'
  | 'onAnimationEnd'
  | 'onAnimationIteration'
  | 'onDrag'
  | 'onDragStart'
  | 'onDragEnd'
  | 'onDragEnter'
  | 'onDragLeave'
  | 'onDragMove'
  | 'onPointerDown'
  | 'onPointerMove'
  | 'onPointerUp'
  | 'onPointerCancel'
  | 'onPointerEnter'
  | 'onPointerLeave'
  | 'onTouchStart'
  | 'onTouchMove'
  | 'onTouchEnd'
  | 'onTouchCancel'
  | 'onMouseDown'
  | 'onMouseMove'
  | 'onMouseUp'
  | 'onMouseEnter'
  | 'onMouseLeave'
  | 'onMouseOver'
  | 'onMouseOut'
>;

export interface CartItemType {
  id: string;
  productId: string;
  variantId: string | null;
  variantName: string | null;
  variantValue: string | null;
  quantity: number;
  product: {
    id: string;
    name: string;
    slug: string;
    price: number | string;
    stock: number;
    sku: string;
    images: Array<{ url: string }>;
    variants: Array<{ id: string; name: string; values: string[]; sortOrder: number }>;
    bulkOffers: Array<{
      id: string;
      minQty: number;
      pricePerItem: number | null;
      percentOff: number | null;
      sortOrder: number;
    }>;
  };
}

export interface CartType {
  id: string;
  items: CartItemType[];
}

export interface OrderItemType {
  id: string;
  productId: string;
  variantName: string | null;
  variantValue: string | null;
  quantity: number;
  price: number | string;
  image: string | null;
  name: string;
  sku: string | null;
}

export interface OrderType {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string | null;
  subtotal: number | string;
  tax: number | string;
  shipping: number | string;
  discount: number | string;
  total: number | string;
  currency: string;
  items: OrderItemType[];
  statusHistory: Array<{ id: string; status: string; note: string | null; createdAt: string }>;
  createdAt: string;
}

export interface AddressType {
  id: string;
  type: string;
  isDefault: boolean;
  firstName: string;
  lastName: string;
  company: string | null;
  address1: string;
  address2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string | null;
}

export interface CategoryType {
  id: string;
  name: string;
  slug: string;
  image: string | null;
}

export interface ProductType {
  id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription: string | null;
  price: number | string;
  comparePrice: number | string | null;
  stock: number;
  sku: string;
  isFeatured: boolean;
  images: Array<{ url: string; alt: string | null; isPrimary: boolean; sortOrder: number }>;
  variants: Array<{ id: string; name: string; values: string[]; sortOrder: number }>;
  bulkOffers: Array<{
    id: string;
    minQty: number;
    pricePerItem: number | null;
    percentOff: number | null;
    sortOrder: number;
  }>;
  category: CategoryType | null;
}
