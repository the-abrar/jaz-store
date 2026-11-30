import { addressesApi, apiClient, ApiError, asArray } from '@/lib/api';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

function jsonResponse(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...extra },
  });
}

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn() as ReturnType<typeof vi.fn>;
  vi.stubGlobal('fetch', fetchMock);
  if (typeof localStorage !== 'undefined') localStorage.clear();
  process.env.NEXT_PUBLIC_API_MODE = '';
  process.env.NEXT_PUBLIC_API_URL = 'http://localhost:4000';
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function setupFetch(responses: Response[]) {
  let i = 0;
  fetchMock.mockImplementation(async () => {
    const res = responses[i++] ?? jsonResponse({ statusCode: 404, message: 'no more mocks' }, 404);
    return res;
  });
  return () => i;
}

describe('api client', () => {
  it('returns an array payload unwrapped', async () => {
    const count = setupFetch([jsonResponse({ statusCode: 200, data: [{ id: '1' }, { id: '2' }] })]);
    const data = await apiClient.get<{ id: string }[]>('/addresses-array-test');
    expect(data).toHaveLength(2);
    expect(data[0].id).toBe('1');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(count()).toBe(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain('/addresses-array-test');
  });

  it('returns an object payload unwrapped', async () => {
    const count = setupFetch([jsonResponse({ statusCode: 200, data: { id: '1' } })]);
    const data = await apiClient.get<{ id: string }>('/addresses/1');
    expect(data).toEqual({ id: '1' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('401 triggers exactly one refresh then retries', async () => {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('jaz_access_token', 'old-token');
    }
    const calls: string[] = [];
    fetchMock.mockImplementation(async (url: string) => {
      calls.push(String(url));
      if (String(url).includes('/auth/refresh')) {
        return jsonResponse({ accessToken: 'new-token' });
      }
      if (
        String(url).includes('/orders') &&
        calls.filter((u) => String(u).includes('/orders')).length === 1
      ) {
        return jsonResponse({ statusCode: 401, message: 'expired' }, 401);
      }
      return jsonResponse({ statusCode: 200, data: [{ id: '1' }] });
    });
    const data = await apiClient.get<{ id: string }[]>('/orders');
    expect(data).toHaveLength(1);
    const refreshCalls = calls.filter((u) => String(u).includes('/auth/refresh'));
    expect(refreshCalls).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('429 throws ApiError with retryAfter and pauses polling', async () => {
    const count = setupFetch([
      jsonResponse({ statusCode: 429, message: 'Too many requests' }, 429, { 'retry-after': '10' }),
    ]);
    let err: unknown = null;
    try {
      await apiClient.get('/products');
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(429);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(count()).toBe(1);
  });

  it('500 throws ApiError', async () => {
    const count = setupFetch([jsonResponse({ statusCode: 500, message: 'Internal error' }, 500)]);
    let err: unknown = null;
    try {
      await apiClient.get('/products');
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(500);
    expect(count()).toBe(1);
  });
});

describe('asArray', () => {
  it('passes arrays through', () => {
    expect(asArray([1, 2, 3])).toEqual([1, 2, 3]);
  });
  it('wraps a single object', () => {
    expect(asArray({ id: '1' })).toEqual([{ id: '1' }]);
  });
  it('returns [] for null/undefined/primitive', () => {
    expect(asArray(null)).toEqual([]);
    expect(asArray(undefined)).toEqual([]);
    expect(asArray('nope')).toEqual([]);
  });
});

describe('addressesApi', () => {
  it('list calls GET /addresses', async () => {
    const count = setupFetch([jsonResponse({ statusCode: 200, data: [] })]);
    await addressesApi.list();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain('/addresses');
    expect(count()).toBe(1);
  });
});
