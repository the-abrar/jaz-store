const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
const FETCH_TIMEOUT_MS = 8000;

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
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_URL}${input}`, {
      ...init,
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
