interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

/**
 * Caché en memoria con TTL y deduplicación de peticiones en curso (in-flight).
 * Evita golpear APIs externas repetidamente ante búsquedas concurrentes idénticas.
 */
export class MemoryCache {
  private readonly store = new Map<string, CacheEntry<unknown>>();
  private readonly inFlight = new Map<string, Promise<unknown>>();

  get<T>(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlSeconds: number): void {
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  async getOrCompute<T>(key: string, ttlSeconds: number, factory: () => Promise<T>): Promise<{ data: T; cached: boolean }> {
    const existing = this.get<T>(key);
    if (existing !== undefined) {
      return { data: existing, cached: true };
    }

    const pending = this.inFlight.get(key) as Promise<T> | undefined;
    if (pending) {
      const data = await pending;
      return { data, cached: true };
    }

    const promise = factory()
      .then((result) => {
        this.set(key, result, ttlSeconds);
        return result;
      })
      .finally(() => {
        this.inFlight.delete(key);
      });

    this.inFlight.set(key, promise);
    const data = await promise;
    return { data, cached: false };
  }

  stats(): { entries: number; inFlight: number } {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (now > entry.expiresAt) {
        this.store.delete(key);
      }
    }
    return {
      entries: this.store.size,
      inFlight: this.inFlight.size,
    };
  }
}

export const appCache = new MemoryCache();
