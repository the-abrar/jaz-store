/**
 * Small TTL in-memory cache for public, slowly-changing data.
 * Avoids repeated database round-trips for endpoints like categories
 * and featured products that do not change on every request.
 */
export class TtlCache<T> {
  private readonly map = new Map<string, { value: T; expiresAt: number }>();
  constructor(private readonly ttlMs: number) {}

  get(key: string): T | null {
    const entry = this.map.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.map.delete(key);
      return null;
    }
    return entry.value;
  }

  set(key: string, value: T): void {
    this.map.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }

  delete(key: string): void {
    this.map.delete(key);
  }
}

export const publicCache = new TtlCache<any>(30_000);
