import { describe, it, expect } from 'vitest';
import { TTLCache, DEFAULT_MAX_SIZE, DEFAULT_TTL_MS } from './ttl_cache';

/**
 * Helper: build a cache with a controllable clock so tests are deterministic
 * and don't depend on real wall-clock sleeps.
 */
function makeCache<K, V>(opts: { max_size?: number; default_ttl_ms?: number } = {}) {
  let current = 0;
  const cache = new TTLCache<K, V>({
    max_size: opts.max_size ?? 3,
    default_ttl_ms: opts.default_ttl_ms ?? 1000,
    now: () => current,
  });
  return {
    cache,
    tick: (ms: number) => {
      current += ms;
    },
    setTime: (t: number) => {
      current = t;
    },
  };
}

describe('TTLCache constants', () => {
  it('exposes named defaults', () => {
    expect(DEFAULT_MAX_SIZE).toBeGreaterThan(0);
    expect(DEFAULT_TTL_MS).toBeGreaterThan(0);
  });
});

describe('TTLCache basic get/set', () => {
  it('stores and retrieves values', () => {
    const { cache } = makeCache<string, number>();
    cache.set('a', 1);
    cache.set('b', 2);
    expect(cache.get('a')).toBe(1);
    expect(cache.get('b')).toBe(2);
    expect(cache.size).toBe(2);
  });

  it('returns undefined for missing keys', () => {
    const { cache } = makeCache<string, number>();
    expect(cache.get('missing')).toBeUndefined();
  });

  it('overwrites existing keys', () => {
    const { cache } = makeCache<string, number>();
    cache.set('a', 1);
    cache.set('a', 2);
    expect(cache.get('a')).toBe(2);
    expect(cache.size).toBe(1);
  });
});

describe('TTLCache expiration', () => {
  it('returns undefined for expired entries on get and lazily evicts them', () => {
    const { cache, tick } = makeCache<string, number>({ default_ttl_ms: 100 });
    cache.set('a', 1);
    expect(cache.get('a')).toBe(1);

    tick(150); // past TTL
    expect(cache.get('a')).toBeUndefined();
    expect(cache.size).toBe(0); // lazy eviction happened
  });

  it('has() returns false for expired entries and evicts them', () => {
    const { cache, tick } = makeCache<string, number>({ default_ttl_ms: 100 });
    cache.set('a', 1);
    expect(cache.has('a')).toBe(true);

    tick(101);
    expect(cache.has('a')).toBe(false);
    expect(cache.size).toBe(0);
  });

  it('per-key ttl_ms overrides the default TTL', () => {
    const { cache, tick } = makeCache<string, number>({ default_ttl_ms: 100 });
    cache.set('short', 1); // uses default 100ms
    cache.set('long', 2, 1000); // custom 1000ms

    tick(150);
    expect(cache.get('short')).toBeUndefined();
    expect(cache.get('long')).toBe(2);

    tick(900); // total 1050ms
    expect(cache.get('long')).toBeUndefined();
  });
});

describe('TTLCache LRU eviction', () => {
  it('evicts the least-recently-used entry when max_size is exceeded', () => {
    const { cache } = makeCache<string, number>({ max_size: 3 });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);

    // Touch 'a' so it becomes MRU; 'b' is now LRU.
    expect(cache.get('a')).toBe(1);

    cache.set('d', 4); // should evict 'b', not 'a' (insertion-oldest).

    expect(cache.has('a')).toBe(true);
    expect(cache.has('b')).toBe(false);
    expect(cache.has('c')).toBe(true);
    expect(cache.has('d')).toBe(true);
    expect(cache.size).toBe(3);
  });

  it('updating an existing key refreshes recency', () => {
    const { cache } = makeCache<string, number>({ max_size: 2 });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('a', 10); // 'a' becomes MRU, 'b' becomes LRU
    cache.set('c', 3); // should evict 'b'

    expect(cache.has('a')).toBe(true);
    expect(cache.get('a')).toBe(10);
    expect(cache.has('b')).toBe(false);
    expect(cache.has('c')).toBe(true);
  });
});

describe('TTLCache delete + has', () => {
  it('delete removes an entry and returns true only when it existed', () => {
    const { cache } = makeCache<string, number>();
    cache.set('a', 1);
    expect(cache.delete('a')).toBe(true);
    expect(cache.has('a')).toBe(false);
    expect(cache.delete('a')).toBe(false);
  });

  it('clear empties the cache', () => {
    const { cache } = makeCache<string, number>();
    cache.set('a', 1);
    cache.set('b', 2);
    cache.clear();
    expect(cache.size).toBe(0);
    expect(cache.has('a')).toBe(false);
  });
});

describe('TTLCache validation', () => {
  it('rejects non-positive max_size', () => {
    expect(() => new TTLCache({ max_size: 0 })).toThrow(RangeError);
    expect(() => new TTLCache({ max_size: -1 })).toThrow(RangeError);
  });

  it('rejects non-positive default_ttl_ms', () => {
    expect(() => new TTLCache({ default_ttl_ms: 0 })).toThrow(RangeError);
  });

  it('rejects non-positive per-call ttl_ms', () => {
    const { cache } = makeCache<string, number>();
    expect(() => cache.set('a', 1, 0)).toThrow(RangeError);
    expect(() => cache.set('a', 1, -5)).toThrow(RangeError);
  });
});
