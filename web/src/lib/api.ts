const API_MODE = process.env.NEXT_PUBLIC_API_MODE; // 'proxy' → same-origin /backend proxy; unset → direct API call

function resolveApiBase(): string {
  // Production proxy mode: only when explicitly opted in AND API_URL is set.
  // The browser calls /backend on the web origin and Next.js rewrites it
  // server-side to API_URL (refresh-token cookies flow through the proxy as
  // same-origin cookies). SSR calls the API directly.
  // Local development (default): call the API directly at NEXT_PUBLIC_API_URL.
  if (API_MODE === 'proxy' && process.env.API_URL) {
    return typeof window !== 'undefined' ? '/backend' : process.env.API_URL!;
  }
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
}

export const API_URL = resolveApiBase();

export interface ApiError extends Error {
  status?: number;
  data?: any;
}

interface Envelope<T = any> {
  statusCode: number;
  timestamp: string;
  path: string;
  data: T;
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

export type RequestInitWithAuth = RequestInit;

export async function api(input: string, init: RequestInitWithAuth = {}): Promise<any> {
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
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(`${API_URL}${input}`, {
      ...init,
      credentials: 'include',
      headers,
      signal: controller.signal,
    });
    return handleResponse(response);
  } finally {
    clearTimeout(timeoutId);
  }
}

export const apiClient = {
  get: (input: string, init?: RequestInitWithAuth) => api(input, { ...init, method: 'GET' }),
  post: (input: string, body?: unknown, init?: RequestInitWithAuth) =>
    api(input, { ...init, method: 'POST', body: body ? JSON.stringify(body) : undefined }),
  put: (input: string, body?: unknown, init?: RequestInitWithAuth) =>
    api(input, { ...init, method: 'PUT', body: body ? JSON.stringify(body) : undefined }),
  patch: (input: string, body?: unknown, init?: RequestInitWithAuth) =>
    api(input, { ...init, method: 'PATCH', body: body ? JSON.stringify(body) : undefined }),
  delete: (input: string, init?: RequestInitWithAuth) => api(input, { ...init, method: 'DELETE' }),
};
