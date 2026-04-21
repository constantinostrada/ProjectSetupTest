import { debounce } from '../debounce';

describe('debounce', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('trailing-only (default)', () => {
    it('invokes after wait_ms since the last call', () => {
      const fn = jest.fn();
      const debounced = debounce(fn, 100);

      debounced('a');
      expect(fn).not.toHaveBeenCalled();

      jest.advanceTimersByTime(50);
      debounced('b');
      expect(fn).not.toHaveBeenCalled();

      jest.advanceTimersByTime(99);
      expect(fn).not.toHaveBeenCalled();

      jest.advanceTimersByTime(1);
      expect(fn).toHaveBeenCalledTimes(1);
      expect(fn).toHaveBeenCalledWith('b');
    });

    it('does not invoke on leading edge by default', () => {
      const fn = jest.fn();
      const debounced = debounce(fn, 100);

      debounced('x');
      expect(fn).not.toHaveBeenCalled();

      jest.advanceTimersByTime(100);
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });

  describe('leading-only', () => {
    it('invokes immediately on first call, not on trailing edge', () => {
      const fn = jest.fn();
      const debounced = debounce(fn, 100, { leading: true, trailing: false });

      debounced('a');
      expect(fn).toHaveBeenCalledTimes(1);
      expect(fn).toHaveBeenCalledWith('a');

      debounced('b');
      debounced('c');
      expect(fn).toHaveBeenCalledTimes(1);

      jest.advanceTimersByTime(100);
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('invokes again after wait period elapses', () => {
      const fn = jest.fn();
      const debounced = debounce(fn, 100, { leading: true, trailing: false });

      debounced('a');
      expect(fn).toHaveBeenCalledTimes(1);

      jest.advanceTimersByTime(150);
      debounced('b');
      expect(fn).toHaveBeenCalledTimes(2);
      expect(fn).toHaveBeenLastCalledWith('b');
    });
  });

  describe('leading + trailing', () => {
    it('invokes on both leading and trailing edges when multiple calls occur', () => {
      const fn = jest.fn();
      const debounced = debounce(fn, 100, { leading: true, trailing: true });

      debounced('a');
      expect(fn).toHaveBeenCalledTimes(1);
      expect(fn).toHaveBeenCalledWith('a');

      debounced('b');
      debounced('c');
      expect(fn).toHaveBeenCalledTimes(1);

      jest.advanceTimersByTime(100);
      expect(fn).toHaveBeenCalledTimes(2);
      expect(fn).toHaveBeenLastCalledWith('c');
    });

    it('only invokes once (leading) if there are no subsequent calls', () => {
      const fn = jest.fn();
      const debounced = debounce(fn, 100, { leading: true, trailing: true });

      debounced('a');
      expect(fn).toHaveBeenCalledTimes(1);

      jest.advanceTimersByTime(100);
      // Only the leading call; no trailing since no pending args
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });

  describe('max_wait_ms', () => {
    it('caps total delay and invokes even if calls keep arriving', () => {
      const fn = jest.fn();
      const debounced = debounce(fn, 100, { max_wait_ms: 250 });

      debounced('a');
      jest.advanceTimersByTime(80);
      debounced('b');
      jest.advanceTimersByTime(80);
      debounced('c');
      jest.advanceTimersByTime(80);
      debounced('d');
      // Total: 240ms elapsed, max not yet reached
      expect(fn).not.toHaveBeenCalled();

      jest.advanceTimersByTime(10);
      // 250ms reached -> max_wait fires
      expect(fn).toHaveBeenCalledTimes(1);
      expect(fn).toHaveBeenLastCalledWith('d');
    });
  });

  describe('cancel', () => {
    it('clears any pending invocation', () => {
      const fn = jest.fn();
      const debounced = debounce(fn, 100);

      debounced('a');
      debounced.cancel();

      jest.advanceTimersByTime(500);
      expect(fn).not.toHaveBeenCalled();
    });

    it('cancel also clears max_wait timer', () => {
      const fn = jest.fn();
      const debounced = debounce(fn, 100, { max_wait_ms: 200 });

      debounced('a');
      debounced.cancel();

      jest.advanceTimersByTime(1000);
      expect(fn).not.toHaveBeenCalled();
    });
  });

  describe('flush', () => {
    it('invokes pending call immediately and returns last result', () => {
      const fn = jest.fn((x: number) => x * 2);
      const debounced = debounce(fn, 100);

      debounced(5);
      expect(fn).not.toHaveBeenCalled();

      const result = debounced.flush();
      expect(fn).toHaveBeenCalledTimes(1);
      expect(fn).toHaveBeenCalledWith(5);
      expect(result).toBe(10);
    });

    it('returns undefined/last result when nothing pending', () => {
      const fn = jest.fn(() => 'ok');
      const debounced = debounce(fn, 100);

      const result = debounced.flush();
      expect(fn).not.toHaveBeenCalled();
      expect(result).toBeUndefined();
    });

    it('flush clears pending timers', () => {
      const fn = jest.fn();
      const debounced = debounce(fn, 100);

      debounced('a');
      debounced.flush();
      expect(fn).toHaveBeenCalledTimes(1);

      jest.advanceTimersByTime(500);
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });

  describe('reset between invocations', () => {
    it('resets the debounce window on each call', () => {
      const fn = jest.fn();
      const debounced = debounce(fn, 100);

      debounced('a');
      jest.advanceTimersByTime(90);
      debounced('b');
      jest.advanceTimersByTime(90);
      debounced('c');
      jest.advanceTimersByTime(90);
      expect(fn).not.toHaveBeenCalled();

      jest.advanceTimersByTime(10);
      expect(fn).toHaveBeenCalledTimes(1);
      expect(fn).toHaveBeenCalledWith('c');
    });

    it('allows re-invocation after the debounce period', () => {
      const fn = jest.fn();
      const debounced = debounce(fn, 100);

      debounced('a');
      jest.advanceTimersByTime(100);
      expect(fn).toHaveBeenCalledTimes(1);
      expect(fn).toHaveBeenCalledWith('a');

      debounced('b');
      jest.advanceTimersByTime(100);
      expect(fn).toHaveBeenCalledTimes(2);
      expect(fn).toHaveBeenLastCalledWith('b');
    });
  });

  describe('pending', () => {
    it('reports whether an invocation is pending', () => {
      const fn = jest.fn();
      const debounced = debounce(fn, 100);

      expect(debounced.pending()).toBe(false);
      debounced('a');
      expect(debounced.pending()).toBe(true);
      jest.advanceTimersByTime(100);
      expect(debounced.pending()).toBe(false);
    });
  });
});
