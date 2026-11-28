/**
 * Bounded in-memory TTL cache with in-flight promise deduplication.
 * Prevents redundant upstream API calls and keeps memory usage capped.
 */
export class TtlCache {
  constructor({ ttlMs = 10 * 60 * 1000, maxEntries = 200 } = {}) {
    this.ttlMs = ttlMs;
    this.maxEntries = maxEntries;
    this.store = new Map();
    this.inFlight = new Map();
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }

    return entry.value;
  }

  set(key, value) {
    if (this.store.size >= this.maxEntries && !this.store.has(key)) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }

    this.store.set(key, {
      value,
      expiresAt: Date.now() + this.ttlMs,
    });
  }

  async getOrLoad(key, loader) {
    const cached = this.get(key);
    if (cached !== null) {
      return { value: cached, cached: true };
    }

    if (this.inFlight.has(key)) {
      const value = await this.inFlight.get(key);
      return { value, cached: true };
    }

    const pending = Promise.resolve()
      .then(loader)
      .then((value) => {
        this.set(key, value);
        return value;
      })
      .finally(() => {
        this.inFlight.delete(key);
      });

    this.inFlight.set(key, pending);
    const value = await pending;
    return { value, cached: false };
  }

  clear() {
    this.store.clear();
    this.inFlight.clear();
  }
}
