/**
 * TTLCache<K, V>
 *
 * A cache with two eviction policies:
 *  1. Time-based: entries expire after `ttl_ms` milliseconds.
 *  2. Size-based: when the cache exceeds `max_size`, the least-recently-used
 *     (LRU) entry is evicted.
 *
 * Design notes (see considered_alternatives in reasoning):
 *  - We rely on the insertion-order guarantee of the native `Map`: by calling
 *    `delete` + `set` on every access we push the entry to the "most recently
 *    used" end. This is O(1) amortized and avoids hand-rolling a doubly-linked
 *    list.
 *  - Expiration is *lazy*: we do not run a background timer. Expired entries
 *    are purged when they are touched by `get`/`has`, or when they happen to
 *    be the LRU victim.
 */

export const DEFAULT_MAX_SIZE = 1000;
export const DEFAULT_TTL_MS = 60_000; // 1 minute

interface CacheEntry<V> {
  value: V;
  expires_at: number; // epoch ms; Infinity means "never"
}

export interface TTLCacheOptions {
  max_size?: number;
  default_ttl_ms?: number;
  /** Injectable clock for deterministic testing. Defaults to Date.now. */
  now?: () => number;
}

export class TTLCache<K, V> {
  private readonly max_size: number;
  private readonly default_ttl_ms: number;
  private readonly now: () => number;
  private readonly store: Map<K, CacheEntry<V>> = new Map();

  constructor(options: TTLCacheOptions = {}) {
    const max_size = options.max_size ?? DEFAULT_MAX_SIZE;
    const default_ttl_ms = options.default_ttl_ms ?? DEFAULT_TTL_MS;

    if (!Number.isFinite(max_size) || max_size <= 0) {
      throw new RangeError(`max_size must be a positive finite number, got ${max_size}`);
    }
    if (!Number.isFinite(default_ttl_ms) || default_ttl_ms <= 0) {
      throw new RangeError(
        `default_ttl_ms must be a positive finite number, got ${default_ttl_ms}`,
      );
    }

    this.max_size = max_size;
    this.default_ttl_ms = default_ttl_ms;
    this.now = options.now ?? Date.now;
  }

  get size(): number {
    return this.store.size;
  }

  /**
   * Returns the value for `key`, or `undefined` if absent or expired.
   * Touching an entry marks it as most-recently-used.
   */
  get(key: K): V | undefined {
    const entry = this.store.get(key);
    if (entry === undefined) return undefined;

    if (entry.expires_at <= this.now()) {
      // Lazy eviction of expired entry.
      this.store.delete(key);
      return undefined;
    }

    // Bump recency: re-insert at the tail of the Map's insertion order.
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  /**
   * Inserts or updates `key`. If `ttl_ms` is provided it overrides the
   * default TTL for this entry only.
   */
  set(key: K, value: V, ttl_ms?: number): void {
    const effective_ttl = ttl_ms ?? this.default_ttl_ms;
    if (!Number.isFinite(effective_ttl) || effective_ttl <= 0) {
      throw new RangeError(`ttl_ms must be a positive finite number, got ${ttl_ms}`);
    }

    // If the key exists, delete it first so re-insertion puts it at the MRU end.
    if (this.store.has(key)) {
      this.store.delete(key);
    }

    this.store.set(key, {
      value,
      expires_at: this.now() + effective_ttl,
    });

    // Size-based LRU eviction. Use a loop in case of future concurrent inserts.
    while (this.store.size > this.max_size) {
      const lru_key = this.store.keys().next().value as K | undefined;
      if (lru_key === undefined) break;
      this.store.delete(lru_key);
    }
  }

  /**
   * Returns true if `key` is present and not expired. Lazily evicts on expiry.
   * Does NOT update recency (mirrors the semantics of Map.has).
   */
  has(key: K): boolean {
    const entry = this.store.get(key);
    if (entry === undefined) return false;
    if (entry.expires_at <= this.now()) {
      this.store.delete(key);
      return false;
    }
    return true;
  }

  delete(key: K): boolean {
    return this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }
}
