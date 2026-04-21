import {
  TokenBucket,
  DEFAULT_CAPACITY,
  DEFAULT_REFILL_PER_SEC,
  MAX_CAPACITY,
} from '../RateLimiter';

describe('TokenBucket', () => {
  let currentTime: number;
  const now = () => currentTime;

  beforeEach(() => {
    currentTime = 1_000_000;
  });

  const advance = (ms: number) => {
    currentTime += ms;
  };

  it('starts full: peek().remaining === capacity', () => {
    const bucket = new TokenBucket({ capacity: 5, refill_per_sec: 1, now });
    expect(bucket.peek().remaining).toBe(5);
  });

  it('take(1) with capacity=5 returns allowed and remaining=4', () => {
    const bucket = new TokenBucket({ capacity: 5, refill_per_sec: 1, now });
    const res = bucket.take(1);
    expect(res.allowed).toBe(true);
    expect(res.remaining).toBe(4);
    expect(res.retry_after_ms).toBeUndefined();
  });

  it('5 consecutive take(1) with capacity=5: 5th allowed=true remaining=0', () => {
    const bucket = new TokenBucket({ capacity: 5, refill_per_sec: 1, now });
    let last;
    for (let i = 0; i < 5; i++) {
      last = bucket.take(1);
    }
    expect(last!.allowed).toBe(true);
    expect(last!.remaining).toBe(0);
  });

  it('take(1) with remaining=0 → allowed=false, retry_after_ms > 0', () => {
    const bucket = new TokenBucket({ capacity: 1, refill_per_sec: 1, now });
    bucket.take(1);
    const res = bucket.take(1);
    expect(res.allowed).toBe(false);
    expect(res.retry_after_ms).toBeGreaterThan(0);
    expect(res.remaining).toBe(0);
  });

  it('refill works: capacity=10, refill=2/s, take(10), advance 1s, take(1) allowed remaining=1', () => {
    const bucket = new TokenBucket({ capacity: 10, refill_per_sec: 2, now });
    bucket.take(10);
    advance(1000);
    const res = bucket.take(1);
    expect(res.allowed).toBe(true);
    expect(res.remaining).toBe(1);
  });

  it('take(n) with n > capacity throws TypeError', () => {
    const bucket = new TokenBucket({ capacity: 5, refill_per_sec: 1, now });
    expect(() => bucket.take(6)).toThrow(TypeError);
  });

  it('capacity=0 throws TypeError', () => {
    expect(() => new TokenBucket({ capacity: 0, refill_per_sec: 1, now })).toThrow(
      TypeError
    );
  });

  it('capacity negative throws TypeError', () => {
    expect(
      () => new TokenBucket({ capacity: -5, refill_per_sec: 1, now })
    ).toThrow(TypeError);
  });

  it('capacity > MAX_CAPACITY throws TypeError', () => {
    expect(
      () => new TokenBucket({ capacity: MAX_CAPACITY + 1, refill_per_sec: 1, now })
    ).toThrow(TypeError);
  });

  it('refill_per_sec=0 throws TypeError', () => {
    expect(
      () => new TokenBucket({ capacity: 5, refill_per_sec: 0, now })
    ).toThrow(TypeError);
  });

  it('refill_per_sec negative throws TypeError', () => {
    expect(
      () => new TokenBucket({ capacity: 5, refill_per_sec: -1, now })
    ).toThrow(TypeError);
  });

  it('refill_per_sec non-finite throws TypeError', () => {
    expect(
      () => new TokenBucket({ capacity: 5, refill_per_sec: Infinity, now })
    ).toThrow(TypeError);
  });

  it('take(0) throws TypeError', () => {
    const bucket = new TokenBucket({ capacity: 5, refill_per_sec: 1, now });
    expect(() => bucket.take(0)).toThrow(TypeError);
  });

  it('take(non-integer) throws TypeError', () => {
    const bucket = new TokenBucket({ capacity: 5, refill_per_sec: 1, now });
    expect(() => bucket.take(1.5)).toThrow(TypeError);
  });

  it('reset() fills the bucket', () => {
    const bucket = new TokenBucket({ capacity: 5, refill_per_sec: 1, now });
    bucket.take(5);
    expect(bucket.peek().remaining).toBe(0);
    bucket.reset();
    expect(bucket.peek().remaining).toBe(5);
  });

  it('retry_after_ms correct: capacity=5, refill=1/s, take(5), take(1) → retry_after_ms ≈ 1000', () => {
    const bucket = new TokenBucket({ capacity: 5, refill_per_sec: 1, now });
    bucket.take(5);
    const res = bucket.take(1);
    expect(res.allowed).toBe(false);
    expect(res.retry_after_ms).toBe(1000);
  });

  it('peek() refills but does not consume', () => {
    const bucket = new TokenBucket({ capacity: 10, refill_per_sec: 2, now });
    bucket.take(10);
    advance(1000);
    expect(bucket.peek().remaining).toBe(2);
    expect(bucket.peek().remaining).toBe(2);
  });

  it('uses default constants when no opts provided', () => {
    const bucket = new TokenBucket();
    expect(bucket.peek().remaining).toBe(DEFAULT_CAPACITY);
    expect(DEFAULT_REFILL_PER_SEC).toBe(1);
  });

  it('refill caps at capacity', () => {
    const bucket = new TokenBucket({ capacity: 5, refill_per_sec: 10, now });
    bucket.take(1);
    advance(10_000);
    expect(bucket.peek().remaining).toBe(5);
  });
});
