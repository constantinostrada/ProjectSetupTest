export const DEFAULT_CAPACITY = 10;
export const DEFAULT_REFILL_PER_SEC = 1;
export const MAX_CAPACITY = 10_000;

export interface RateLimiterOptions {
  capacity?: number;
  refill_per_sec?: number;
  now?: () => number;
}

export interface TakeResult {
  allowed: boolean;
  remaining: number;
  retry_after_ms?: number;
}

function isInteger(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && Number.isInteger(n);
}

export class TokenBucket {
  private readonly capacity: number;
  private readonly refill_per_sec: number;
  private readonly nowFn: () => number;
  private remaining: number;
  private last_refill_ms: number;

  constructor(opts: RateLimiterOptions = {}) {
    const capacity = opts.capacity ?? DEFAULT_CAPACITY;
    const refill_per_sec = opts.refill_per_sec ?? DEFAULT_REFILL_PER_SEC;

    if (!isInteger(capacity) || capacity < 1 || capacity > MAX_CAPACITY) {
      throw new TypeError(
        `capacity must be an integer between 1 and ${MAX_CAPACITY}`
      );
    }
    if (
      typeof refill_per_sec !== 'number' ||
      !Number.isFinite(refill_per_sec) ||
      refill_per_sec <= 0
    ) {
      throw new TypeError('refill_per_sec must be a finite number > 0');
    }

    this.capacity = capacity;
    this.refill_per_sec = refill_per_sec;
    this.nowFn = opts.now ?? (() => Date.now());
    this.remaining = capacity;
    this.last_refill_ms = this.nowFn();
  }

  private refill(): void {
    const now = this.nowFn();
    const elapsed = now - this.last_refill_ms;
    if (elapsed > 0) {
      const add = (elapsed * this.refill_per_sec) / 1000;
      this.remaining = Math.min(this.capacity, this.remaining + add);
      this.last_refill_ms = now;
    }
  }

  take(n: number = 1): TakeResult {
    if (!isInteger(n) || n < 1) {
      throw new TypeError('n must be an integer >= 1');
    }
    if (n > this.capacity) {
      throw new TypeError('n must be <= capacity');
    }

    this.refill();

    if (this.remaining >= n) {
      this.remaining -= n;
      return {
        allowed: true,
        remaining: Math.floor(this.remaining),
      };
    }

    const deficit = n - this.remaining;
    const retry_after_ms = Math.ceil((deficit / this.refill_per_sec) * 1000);
    return {
      allowed: false,
      remaining: Math.floor(this.remaining),
      retry_after_ms,
    };
  }

  peek(): { remaining: number } {
    this.refill();
    return { remaining: Math.floor(this.remaining) };
  }

  reset(): void {
    this.remaining = this.capacity;
    this.last_refill_ms = this.nowFn();
  }
}
