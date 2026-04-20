import {
  withRetry,
  DEFAULT_MAX_ATTEMPTS,
  INITIAL_DELAY_MS,
  MAX_DELAY_MS,
  BACKOFF_FACTOR,
  JITTER_RATIO,
} from './RetryHelper';

describe('RetryHelper', () => {
  describe('constants', () => {
    it('exports expected constant values', () => {
      expect(DEFAULT_MAX_ATTEMPTS).toBe(3);
      expect(INITIAL_DELAY_MS).toBe(100);
      expect(MAX_DELAY_MS).toBe(5000);
      expect(BACKOFF_FACTOR).toBe(2);
      expect(JITTER_RATIO).toBe(0.2);
    });
  });

  describe('sync validation (TypeError)', () => {
    it('throws TypeError when max_attempts=0', () => {
      expect(() => withRetry(async () => 1, { max_attempts: 0 })).toThrow(TypeError);
    });

    it('throws TypeError when max_attempts is not integer', () => {
      expect(() => withRetry(async () => 1, { max_attempts: 1.5 })).toThrow(TypeError);
    });

    it('throws TypeError when jitter_ratio=1.5', () => {
      expect(() => withRetry(async () => 1, { jitter_ratio: 1.5 })).toThrow(TypeError);
    });

    it('throws TypeError when initial_delay_ms=-1', () => {
      expect(() => withRetry(async () => 1, { initial_delay_ms: -1 })).toThrow(TypeError);
    });

    it('throws TypeError when max_delay_ms < initial_delay_ms', () => {
      expect(() =>
        withRetry(async () => 1, { initial_delay_ms: 1000, max_delay_ms: 500 }),
      ).toThrow(TypeError);
    });

    it('throws TypeError when backoff_factor < 1', () => {
      expect(() => withRetry(async () => 1, { backoff_factor: 0.5 })).toThrow(TypeError);
    });
  });

  describe('retry behavior', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('returns immediately on first attempt success (no retry)', async () => {
      const op = jest.fn().mockResolvedValue('ok');
      const on_retry = jest.fn();

      const result = await withRetry(op, { on_retry });

      expect(result).toBe('ok');
      expect(op).toHaveBeenCalledTimes(1);
      expect(on_retry).not.toHaveBeenCalled();
    });

    it('retries once when first fails, succeeds on second (on_retry called once)', async () => {
      const op = jest
        .fn()
        .mockRejectedValueOnce(new Error('fail1'))
        .mockResolvedValueOnce('ok');
      const on_retry = jest.fn();

      const promise = withRetry(op, { jitter_ratio: 0, on_retry });
      await jest.runAllTimersAsync();
      const result = await promise;

      expect(result).toBe('ok');
      expect(op).toHaveBeenCalledTimes(2);
      expect(on_retry).toHaveBeenCalledTimes(1);
      expect(on_retry).toHaveBeenCalledWith(1, expect.any(Error), 100);
    });

    it('rethrows last error after exhausting max_attempts', async () => {
      const err1 = new Error('e1');
      const err2 = new Error('e2');
      const err3 = new Error('e3');
      const op = jest
        .fn()
        .mockRejectedValueOnce(err1)
        .mockRejectedValueOnce(err2)
        .mockRejectedValueOnce(err3);

      const promise = withRetry(op, { jitter_ratio: 0, max_attempts: 3 });
      const caught = promise.catch((e) => e);
      await jest.runAllTimersAsync();
      const result = await caught;

      expect(result).toBe(err3);
      expect(op).toHaveBeenCalledTimes(3);
    });

    it('rethrows immediately when is_retryable returns false (no retry)', async () => {
      const err = new Error('fatal');
      const op = jest.fn().mockRejectedValue(err);
      const is_retryable = jest.fn().mockReturnValue(false);
      const on_retry = jest.fn();

      await expect(
        withRetry(op, { is_retryable, on_retry, jitter_ratio: 0 }),
      ).rejects.toBe(err);

      expect(op).toHaveBeenCalledTimes(1);
      expect(is_retryable).toHaveBeenCalledTimes(1);
      expect(on_retry).not.toHaveBeenCalled();
    });

    it('with jitter_ratio=0, delays are exactly 100/200/400 ms', async () => {
      const op = jest
        .fn()
        .mockRejectedValueOnce(new Error('1'))
        .mockRejectedValueOnce(new Error('2'))
        .mockRejectedValueOnce(new Error('3'))
        .mockResolvedValueOnce('ok');
      const on_retry = jest.fn();

      const promise = withRetry(op, {
        jitter_ratio: 0,
        max_attempts: 4,
        initial_delay_ms: 100,
        backoff_factor: 2,
        max_delay_ms: 10000,
        on_retry,
      });

      await jest.runAllTimersAsync();
      await promise;

      expect(on_retry).toHaveBeenNthCalledWith(1, 1, expect.any(Error), 100);
      expect(on_retry).toHaveBeenNthCalledWith(2, 2, expect.any(Error), 200);
      expect(on_retry).toHaveBeenNthCalledWith(3, 3, expect.any(Error), 400);
    });

    it('caps delay at max_delay when calculated exceeds it', async () => {
      const op = jest
        .fn()
        .mockRejectedValueOnce(new Error('1'))
        .mockRejectedValueOnce(new Error('2'))
        .mockRejectedValueOnce(new Error('3'))
        .mockResolvedValueOnce('ok');
      const on_retry = jest.fn();

      const promise = withRetry(op, {
        jitter_ratio: 0,
        max_attempts: 4,
        initial_delay_ms: 1000,
        backoff_factor: 10,
        max_delay_ms: 3000,
        on_retry,
      });

      await jest.runAllTimersAsync();
      await promise;

      expect(on_retry).toHaveBeenNthCalledWith(1, 1, expect.any(Error), 1000);
      expect(on_retry).toHaveBeenNthCalledWith(2, 2, expect.any(Error), 3000);
      expect(on_retry).toHaveBeenNthCalledWith(3, 3, expect.any(Error), 3000);
    });

    it('with jitter > 0, delay is within [cap*(1-ratio), cap*(1+ratio)]', async () => {
      const randomSpy = jest.spyOn(Math, 'random');
      randomSpy.mockReturnValueOnce(0).mockReturnValueOnce(0.9999999);

      const op = jest
        .fn()
        .mockRejectedValueOnce(new Error('1'))
        .mockRejectedValueOnce(new Error('2'))
        .mockResolvedValueOnce('ok');
      const on_retry = jest.fn();

      const promise = withRetry(op, {
        jitter_ratio: 0.2,
        max_attempts: 3,
        initial_delay_ms: 100,
        backoff_factor: 2,
        max_delay_ms: 10000,
        on_retry,
      });

      await jest.runAllTimersAsync();
      await promise;

      const firstDelay = on_retry.mock.calls[0][2] as number;
      const secondDelay = on_retry.mock.calls[1][2] as number;

      expect(firstDelay).toBeGreaterThanOrEqual(80);
      expect(firstDelay).toBeLessThanOrEqual(120);
      expect(secondDelay).toBeGreaterThanOrEqual(160);
      expect(secondDelay).toBeLessThanOrEqual(240);

      randomSpy.mockRestore();
    });

    it('on_retry is called BEFORE the wait', async () => {
      const order: string[] = [];
      const op = jest.fn(async () => {
        order.push('op');
        throw new Error('boom');
      });
      const on_retry = jest.fn(() => {
        order.push('on_retry');
      });

      const promise = withRetry(op, {
        max_attempts: 2,
        jitter_ratio: 0,
        initial_delay_ms: 50,
        on_retry,
      }).catch(() => {});

      await jest.runAllTimersAsync();
      await promise;

      expect(order).toEqual(['op', 'on_retry', 'op']);
    });

    it('respects custom is_retryable returning true', async () => {
      const err1 = new Error('retryable');
      const op = jest
        .fn()
        .mockRejectedValueOnce(err1)
        .mockResolvedValueOnce('ok');
      const is_retryable = jest.fn().mockReturnValue(true);

      const promise = withRetry(op, { is_retryable, jitter_ratio: 0 });
      await jest.runAllTimersAsync();
      const result = await promise;

      expect(result).toBe('ok');
      expect(is_retryable).toHaveBeenCalledWith(err1);
      expect(op).toHaveBeenCalledTimes(2);
    });
  });
});
