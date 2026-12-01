const API_MODE = process.env.NEXT_PUBLIC_API_MODE;

function isLocalhostHost(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1' || hostname === '';
}

function resolveApiBase(): string {
  // Server (SSR/RSC): base is API_URL directly. Required in production.
  if (typeof window === 'undefined') {
    if (!process.env.API_URL) {
      if (process.env.NODE_ENV === 'production') {
        throw new Error('[api.ts] API_URL is required in production builds');
      }
      return 'http://localhost:4000';
    }
    return process.env.API_URL!.replace(/\/+$/, '');
  }

  // Browser: same-origin proxy base in proxy mode or on any non-localhost host.
  if (API_MODE === 'proxy') return '/backend';
  if (!isLocalhostHost(window.location.hostname)) return '/backend';
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
}

export const API_URL = resolveApiBase();

export class ApiError extends Error {
  status?: number;
  data?: any;
  constructor(message: string, status?: number, data?: any) {
    super(message);
    this.status = status;
    this.data = data;
    this.name = 'ApiError';
  }
}

interface Envelope<T = any> {
  statusCode: number;
  timestamp: string;
  path: string;
  data: T;
}

/** Normalize a possibly-single-object payload into an array. Only use where the
 *  API can legitimately return a single object instead of a list. */
export function asArray<T = any>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value === null || value === undefined) return [];
  if (typeof value === 'object') return [value as T];
  return [];
}

// ---------------------------------------------------------------------------
// Typed API domain types
// ---------------------------------------------------------------------------

export interface Address {
  id: string;
  userId: string;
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
  phone: string;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  image?: string | null;
}

export interface ProductImage {
  id: string;
  productId: string;
  url: string;
  sortOrder: number;
  altText?: string | null;
}

export interface ProductVariant {
  id: string;
  productId: string;
  name: string;
  value: string;
  priceAdjustment: number;
  stock: number;
  sortOrder: number;
}

export interface BulkOffer {
  id: string;
  productId: string;
  minQuantity: number;
  price: number;
  sortOrder: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  shortDescription?: string | null;
  price: number;
  comparePrice?: number | null;
  stock: number;
  sku: string;
  categoryId: string;
  category?: Category | null;
  images: ProductImage[];
  variants: ProductVariant[];
  bulkOffers: BulkOffer[];
  seller: {
    id: string;
    name: string;
    sellerProfile: { storeName: string; slug: string; status: string };
  };
  isActive: boolean;
  isFeatured: boolean;
  averageRating?: number;
  reviewCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductListResult {
  items: Product[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface CartItem {
  id: string;
  productId: string;
  variantId?: string | null;
  quantity: number;
  product: Product;
}

export interface Cart {
  id: string;
  userId: string;
  items: CartItem[];
  total: number;
  itemCount: number;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  price: number;
  variant?: string | null;
  product: Product;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  status: string;
  total: number;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
  shippingAddress?: Address | null;
}

export interface WishlistItem {
  id: string;
  product: Product;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  readAt: string | null;
  createdAt: string;
  data?: any;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  title?: string | null;
  content: string;
  isApproved: boolean;
  createdAt: string;
}

interface CacheEntry<T = any> {
  value: T;
  expiresAt: number;
}

const publicCache = new Map<string, CacheEntry>();
const PUBLIC_CACHE_TTL_MS = 45_000;

const PUBLIC_GET_PREFIXES = ['/categories', '/products', '/seller-profile', '/health'];

function isPublicGet(input: string): boolean {
  return PUBLIC_GET_PREFIXES.some((p) => input.startsWith(p));
}

function cacheGet(key: string): any | null {
  const entry = publicCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    publicCache.delete(key);
    return null;
  }
  return entry.value;
}

function cacheSet(key: string, value: any): void {
  publicCache.set(key, { value, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS });
}

function cacheKey(input: string, init: RequestInit): string {
  return input + JSON.stringify(init?.headers ?? {});
}

// In-flight request dedupe for GETs
const inFlight = new Map<string, Promise<any>>();

// Single-flight token refresh
let refreshPromise: Promise<string | null> | null = null;
let refreshExpiry = 0;

let toastAdd:
  | ((
      title: string,
      opts?: { description?: string; variant?: 'success' | 'error' | 'default' },
    ) => void)
  | null = null;
export function setToastAdd(
  fn: (title: string, opts?: { description?: string; variant?: string }) => void,
) {
  toastAdd = fn;
}

let pollingPausedUntil = 0;

export function isPollingPaused(): boolean {
  return Date.now() < pollingPausedUntil;
}

export function pausePolling(ms: number): void {
  pollingPausedUntil = Date.now() + ms;
}

function handle429(response: Response): void {
  const retryAfter = response.headers.get('retry-after');
  const seconds = retryAfter ? Math.max(parseInt(retryAfter, 10) || 5, 1) : 5;
  pausePolling(seconds * 1000);
  if (toastAdd) {
    toastAdd('Too many requests', {
      description: `Please wait ${seconds} second${seconds !== 1 ? 's' : ''} before trying again.`,
      variant: 'error',
    });
  }
}

async function handleResponse(response: Response): Promise<any> {
  const body = (await response.json().catch(() => null)) as Envelope | null;
  if (!response.ok) {
    const err = new ApiError(
      body?.data?.message ?? `Request failed: ${response.status}`,
      response.status,
      body,
    );
    throw err;
  }
  return body?.data ?? null;
}

async function refreshAccessToken(): Promise<string | null> {
  const now = Date.now();
  if (refreshPromise && now < refreshExpiry) {
    return refreshPromise;
  }
  refreshExpiry = now + 30_000;
  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      const token = data?.accessToken ?? null;
      if (token) {
        if (typeof window !== 'undefined') {
          localStorage.setItem('jaz_access_token', token);
        }
      }
      return token;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
      refreshExpiry = 0;
    }
  })();
  return refreshPromise;
}

const DEFAULT_TIMEOUT_MS = 8000;

export async function api(input: string, init: RequestInit = {}): Promise<any> {
  const isGet = init.method === 'GET' || !init.method;
  const key = isGet ? cacheKey(input, init) : null;

  // Public GET cache
  if (isGet && key) {
    const cached = cacheGet(key);
    if (cached !== null) return cached;
    // Dedupe in-flight requests for the same GET
    const existing = inFlight.get(key);
    if (existing) return existing;
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init.headers as Record<string, string>) ?? {}),
  };

  const accessToken =
    typeof window !== 'undefined' ? localStorage.getItem('jaz_access_token') : null;
  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  // If the caller passed an AbortSignal (e.g. search cancel-on-change), abort
  // our controller when it fires so the fetch is cancelled.
  if (init.signal) {
    init.signal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  const makeRequest = (token: string | null): Promise<Response> => {
    const h: Record<string, string> = { ...headers };
    if (token) h['Authorization'] = `Bearer ${token}`;
    return fetch(`${API_URL}${input}`, {
      ...init,
      credentials: 'include',
      headers: h,
      signal: controller.signal,
    }).then(async (response) => {
      if (response.status === 401 && accessToken) {
        const newToken = await refreshAccessToken();
        if (newToken) {
          return fetch(`${API_URL}${input}`, {
            ...init,
            credentials: 'include',
            headers: { ...h, Authorization: `Bearer ${newToken}` },
            signal: controller.signal,
          });
        }
        throw new ApiError('Session expired, please sign in again');
      }
      return response;
    });
  };

  // The promise stored for dedupe must resolve to the *data*, not the raw
  // Response, so concurrent callers for the same GET all get the payload.
  const responsePromise = makeRequest(accessToken);
  const dataPromise = (async (): Promise<any> => {
    const response = await responsePromise;
    if (response.status === 429) {
      handle429(response);
      const body = (await response.json().catch(() => null)) as Envelope | null;
      throw new ApiError(body?.data?.message ?? 'Too many requests', 429, body);
    }
    return handleResponse(response);
  })();

  if (isGet && key) {
    inFlight.set(key, dataPromise);
  }

  try {
    const data = await dataPromise;

    if (isGet && key) {
      cacheSet(key, data);
      inFlight.delete(key);
    }
    return data;
  } catch (err: any) {
    if (isGet && key) {
      inFlight.delete(key);
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

export const apiClient = {
  get: <T = any>(input: string, init?: RequestInit): Promise<T> =>
    api(input, { ...init, method: 'GET' }) as Promise<T>,
  post: <T = any>(input: string, body?: unknown, init?: RequestInit): Promise<T> =>
    api(input, {
      ...init,
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    }) as Promise<T>,
  put: <T = any>(input: string, body?: unknown, init?: RequestInit): Promise<T> =>
    api(input, {
      ...init,
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    }) as Promise<T>,
  patch: <T = any>(input: string, body?: unknown, init?: RequestInit): Promise<T> =>
    api(input, {
      ...init,
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    }) as Promise<T>,
  delete: <T = any>(input: string, init?: RequestInit): Promise<T> =>
    api(input, { ...init, method: 'DELETE' }) as Promise<T>,
};

/**
 * Polling helper: only runs while the tab is visible and the user is logged in.
 * Stops on error with exponential backoff; stops when `shouldStop` returns true.
 */
export function createPoller(options: {
  fn: () => Promise<void>;
  intervalMs: number;
  shouldStop?: () => boolean;
  maxIntervalMs?: number;
}) {
  let running = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let backoff = 1;

  const start = () => {
    if (running) return;
    running = true;
    run();
  };

  const stop = () => {
    running = false;
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    backoff = 1;
  };

  const run = async () => {
    if (!running) return;
    if (document.visibilityState !== 'visible') {
      timer = setTimeout(run, 1000);
      return;
    }
    if (isPollingPaused()) {
      timer = setTimeout(run, 1000);
      return;
    }
    if (options.shouldStop?.()) {
      running = false;
      return;
    }
    try {
      await options.fn();
      backoff = 1;
      timer = setTimeout(run, options.intervalMs);
    } catch {
      backoff = Math.min(backoff * 2, options.maxIntervalMs ?? 300_000);
      timer = setTimeout(run, backoff);
    }
  };

  return { start, stop };
}

// ---------------------------------------------------------------------------
// Typed API functions (thin wrappers over apiClient; throw typed ApiError on
// non-2xx, return only the unwrapped payload on success).
// ---------------------------------------------------------------------------

export const addressesApi = {
  list: () => apiClient.get<Address[]>('/addresses'),
  get: (id: string) => apiClient.get<Address>(`/addresses/${id}`),
  create: (body: unknown) => apiClient.post<Address>('/addresses', body),
  update: (id: string, body: unknown) => apiClient.patch<Address>(`/addresses/${id}`, body),
  remove: (id: string) => apiClient.delete<Address>(`/addresses/${id}`),
};

export const categoriesApi = {
  list: () => apiClient.get<Category[]>('/categories'),
  get: (slug: string) => apiClient.get<Category>(`/categories/slug/${encodeURIComponent(slug)}`),
};

export const productsApi = {
  list: (params?: Record<string, string | number | boolean | undefined>) => {
    const search = new URLSearchParams();
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) search.set(key, String(value));
      }
    }
    const q = search.toString() ? `?${search.toString()}` : '';
    return apiClient.get<ProductListResult>(`/products${q}`);
  },
  detail: (slug: string) => apiClient.get<Product>(`/products/slug/${encodeURIComponent(slug)}`),
  related: (slug: string, limit = 8) =>
    apiClient.get<ProductListResult>(
      `/products/related/${encodeURIComponent(slug)}?limit=${limit}`,
    ),
  bySeller: (sellerSlug: string, limit = 4) =>
    apiClient.get<ProductListResult>(
      `/products/seller/${encodeURIComponent(sellerSlug)}?limit=${limit}`,
    ),
  suggest: (q: string) =>
    apiClient.get<{ products: Product[]; categories: Category[] }>(
      `/products/suggest?q=${encodeURIComponent(q)}`,
    ),
};

export const cartApi = {
  get: () => apiClient.get<Cart>('/cart'),
  addItem: (body: unknown) => apiClient.post<Cart>('/cart/items', body),
  updateItem: (id: string, body: unknown) => apiClient.patch<Cart>(`/cart/items/${id}`, body),
  removeItem: (id: string) => apiClient.delete<Cart>(`/cart/items/${id}`),
  clear: () => apiClient.delete<Cart>('/cart'),
  mergeGuest: (items: unknown) => apiClient.post<Cart>('/cart/merge', items),
};

export const ordersApi = {
  list: () => apiClient.get<Order[]>('/orders'),
  get: (id: string) => apiClient.get<Order>(`/orders/${id}`),
  cancel: (id: string) => apiClient.delete<Order>(`/orders/${id}`),
};

export const wishlistApi = {
  list: () => apiClient.get<WishlistItem[]>('/wishlist'),
  addItem: (productId: string) => apiClient.post<WishlistItem>(`/wishlist/items/${productId}`),
  removeItem: (productId: string) => apiClient.delete<WishlistItem>(`/wishlist/items/${productId}`),
  check: (productId: string) =>
    apiClient.get<{ inWishlist: boolean }>(`/wishlist/check/${productId}`),
};

export const notificationsApi = {
  list: (page?: number, limit?: number) => {
    const search = new URLSearchParams();
    if (page !== undefined) search.set('page', String(page));
    if (limit !== undefined) search.set('limit', String(limit));
    const q = search.toString() ? `?${search.toString()}` : '';
    return apiClient.get<Notification[]>(`/notifications${q}`);
  },
  unreadCount: () => apiClient.get<{ count: number }>('/notifications/unread-count'),
  markRead: (id: string) => apiClient.patch<{ id: string }>(`/notifications/${id}/read`),
  markAllRead: () => apiClient.patch<{ count: number }>('/notifications/read-all'),
};

export const reviewsApi = {
  list: (productId: string) =>
    apiClient.get<Review[]>(`/reviews/product/${encodeURIComponent(productId)}`),
};
