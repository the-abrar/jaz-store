const API_MODE = process.env.NEXT_PUBLIC_API_MODE;

function resolveApiBase(): string {
  if (API_MODE === 'proxy' && process.env.API_URL) {
    return typeof window !== 'undefined' ? '/backend' : process.env.API_URL!;
  }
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
    const err: ApiError = new Error(body?.data?.message ?? `Request failed: ${response.status}`);
    err.status = response.status;
    err.data = body;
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
    // Dedupe in-flight
    if (inFlight.has(key)) return inFlight.get(key)!;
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

  let promise: Promise<Response>;
  if (isGet && key) {
    const existing = inFlight.get(key);
    if (existing) return existing;
    promise = makeRequest(accessToken);
    inFlight.set(key, promise);
  } else {
    promise = makeRequest(accessToken);
  }

  try {
    const response = await promise;

    if (response.status === 429) {
      handle429(response);
      const body = (await response.json().catch(() => null)) as Envelope | null;
      const err: ApiError = new Error(body?.data?.message ?? 'Too many requests');
      err.status = 429;
      err.data = body;
      throw err;
    }

    const data = await handleResponse(response);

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
  get: (input: string, init?: RequestInit) => api(input, { ...init, method: 'GET' }),
  post: (input: string, body?: unknown, init?: RequestInit) =>
    api(input, { ...init, method: 'POST', body: body ? JSON.stringify(body) : undefined }),
  put: (input: string, body?: unknown, init?: RequestInit) =>
    api(input, { ...init, method: 'PUT', body: body ? JSON.stringify(body) : undefined }),
  patch: (input: string, body?: unknown, init?: RequestInit) =>
    api(input, { ...init, method: 'PATCH', body: body ? JSON.stringify(body) : undefined }),
  delete: (input: string, init?: RequestInit) => api(input, { ...init, method: 'DELETE' }),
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
