import {
  retry,
  computeBackoff,
  applyJitter,
  DEFAULT_BASE_DELAY_MS,
  DEFAULT_MAX_DELAY_MS,
  DEFAULT_MAX_ATTEMPTS,
} from '../retry';

describe('computeBackoff', () => {
  it('follows min(base * 2^(attempt-1), max)', () => {
    expect(computeBackoff(1, 100, 10_000)).toBe(100);
    expect(computeBackoff(2, 100, 10_000)).toBe(200);
    expect(computeBackoff(3, 100, 10_000)).toBe(400);
    expect(computeBackoff(10, 100, 1_000)).toBe(1_000); // capped
  });
});

describe('applyJitter', () => {
  it('full jitter is within [0, raw]', () => {
    for (let i = 0; i < 100; i++) {
      const v = applyJitter(1000, 'full', Math.random);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1000);
    }
  });

  it('equal jitter is within [raw/2, raw]', () => {
    for (let i = 0; i < 100; i++) {
      const v = applyJitter(1000, 'equal', Math.random);
      expect(v).toBeGreaterThanOrEqual(500);
      expect(v).toBeLessThanOrEqual(1000);
    }
  });

  it('none returns raw', () => {
    expect(applyJitter(1000, 'none')).toBe(1000);
  });
});

describe('default constants', () => {
  it('are exposed with expected values', () => {
    expect(DEFAULT_MAX_ATTEMPTS).toBe(3);
    expect(DEFAULT_BASE_DELAY_MS).toBe(100);
    expect(DEFAULT_MAX_DELAY_MS).toBe(30_000);
  });
});

describe('retry', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('returns immediately on first-try success', async () => {
    const fn = jest.fn().mockResolvedValue('ok');
    await expect(retry(fn)).resolves.toBe('ok');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('succeeds after N failures', async () => {
    const fn = jest
      .fn()
      .mockRejectedValueOnce(new Error('a'))
      .mockRejectedValueOnce(new Error('b'))
      .mockResolvedValueOnce('ok');

    const p = retry(fn, {
      max_attempts: 5,
      base_delay_ms: 100,
      max_delay_ms: 10_000,
      jitter: 'none',
    });

    await jest.runAllTimersAsync();
    await expect(p).resolves.toBe('ok');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('rejects with the LAST error after exhausting max_attempts', async () => {
    const err1 = new Error('first');
    const err2 = new Error('second');
    const err3 = new Error('last');
    const fn = jest
      .fn()
      .mockRejectedValueOnce(err1)
      .mockRejectedValueOnce(err2)
      .mockRejectedValueOnce(err3);

    const p = retry(fn, {
      max_attempts: 3,
      base_delay_ms: 50,
      max_delay_ms: 1000,
      jitter: 'none',
    });
    const assertion = expect(p).rejects.toBe(err3);
    await jest.runAllTimersAsync();
    await assertion;
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('short-circuits when shouldRetry returns false', async () => {
    const err = new Error('fatal');
    const fn = jest.fn().mockRejectedValue(err);
    const shouldRetry = jest.fn().mockReturnValue(false);

    await expect(
      retry(fn, { max_attempts: 5, shouldRetry, jitter: 'none' }),
    ).rejects.toBe(err);

    expect(fn).toHaveBeenCalledTimes(1);
    expect(shouldRetry).toHaveBeenCalledWith(err, 1);
  });

  it('aborts mid-wait with signal.reason and does not call fn again', async () => {
    const fn = jest.fn().mockRejectedValue(new Error('nope'));
    const controller = new AbortController();
    const reason = new Error('user-abort');

    const p = retry(fn, {
      max_attempts: 10,
      base_delay_ms: 1000,
      max_delay_ms: 10_000,
      jitter: 'none',
      signal: controller.signal,
    });
    const assertion = expect(p).rejects.toBe(reason);

    // Let the first attempt run and fail.
    await Promise.resolve();
    await Promise.resolve();
    expect(fn).toHaveBeenCalledTimes(1);

    // Abort mid-wait.
    controller.abort(reason);

    await assertion;
    // fn must NOT have been called again.
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('jitter stays bounded within expected range via setTimeout delays', async () => {
    jest.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(0.999);
    const setTimeoutSpy = jest.spyOn(globalThis, 'setTimeout');

    const fn = jest
      .fn()
      .mockRejectedValueOnce(new Error('fail 1'))
      .mockRejectedValueOnce(new Error('fail 2'))
      .mockResolvedValue('ok');

    const promise = retry(fn, {
      base_delay_ms: 100,
      max_delay_ms: 500,
      max_attempts: 3,
      jitter: 'full',
    });

    await jest.runAllTimersAsync();
    await expect(promise).resolves.toBe('ok');

    // Two waits scheduled (between attempts).
    const delayCalls = setTimeoutSpy.mock.calls.filter(
      (call) => typeof call[1] === 'number',
    );
    expect(delayCalls.length).toBeGreaterThanOrEqual(2);

    // Attempt 1 raw backoff: min(100*2^0, 500) = 100 -> full jitter in [0,100]
    const firstDelay = delayCalls[0][1] as number;
    expect(firstDelay).toBeGreaterThanOrEqual(0);
    expect(firstDelay).toBeLessThanOrEqual(100);

    // Attempt 2 raw backoff: min(100*2^1, 500) = 200 -> full jitter in [0,200]
    const secondDelay = delayCalls[1][1] as number;
    expect(secondDelay).toBeGreaterThanOrEqual(0);
    expect(secondDelay).toBeLessThanOrEqual(200);
  });

  it('jitter stays bounded across attempts (property check)', () => {
    for (let attempt = 1; attempt <= 6; attempt++) {
      const raw = computeBackoff(attempt, 100, 5_000);
      expect(raw).toBeLessThanOrEqual(5_000);
      for (let i = 0; i < 50; i++) {
        const d = applyJitter(raw, 'full', Math.random);
        expect(d).toBeGreaterThanOrEqual(0);
        expect(d).toBeLessThanOrEqual(raw);
      }
    }
  });
});
