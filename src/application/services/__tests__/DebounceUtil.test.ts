import {
  debounce,
  DEFAULT_WAIT_MS,
  MAX_WAIT_MS,
} from '../DebounceUtil';

describe('DebounceUtil', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it('invokes fn once after wait_ms with given args (single call)', () => {
    const fn = jest.fn();
    const d = debounce(fn, 100);
    d('a', 1);
    expect(fn).not.toHaveBeenCalled();
    jest.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('a', 1);
  });

  it('3 rapid calls -> fn called once with LAST args', () => {
    const fn = jest.fn();
    const d = debounce(fn, 100);
    d('a');
    d('b');
    d('c');
    jest.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('c');
  });

  it('cancel() before timer -> fn NOT called', () => {
    const fn = jest.fn();
    const d = debounce(fn, 100);
    d('x');
    d.cancel();
    jest.advanceTimersByTime(500);
    expect(fn).not.toHaveBeenCalled();
    expect(d.pending()).toBe(false);
  });

  it('flush() invokes fn immediately with last pending args; pending=false after', () => {
    const fn = jest.fn();
    const d = debounce(fn, 100);
    d('first');
    d('second');
    expect(d.pending()).toBe(true);
    d.flush();
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('second');
    expect(d.pending()).toBe(false);
    jest.advanceTimersByTime(500);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('flush() without pending is no-op', () => {
    const fn = jest.fn();
    const d = debounce(fn, 100);
    d.flush();
    expect(fn).not.toHaveBeenCalled();
    expect(d.pending()).toBe(false);
  });

  it('pending() is true during timer, false after firing', () => {
    const fn = jest.fn();
    const d = debounce(fn, 100);
    expect(d.pending()).toBe(false);
    d('z');
    expect(d.pending()).toBe(true);
    jest.advanceTimersByTime(100);
    expect(d.pending()).toBe(false);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('wait_ms=0 -> TypeError (sync)', () => {
    expect(() => debounce(() => undefined, 0)).toThrow(TypeError);
  });

  it('wait_ms=15000 (> MAX_WAIT_MS) -> TypeError (sync)', () => {
    expect(() => debounce(() => undefined, 15000)).toThrow(TypeError);
  });

  it('negative wait_ms -> TypeError', () => {
    expect(() => debounce(() => undefined, -10)).toThrow(TypeError);
  });

  it('non-finite wait_ms -> TypeError', () => {
    expect(() => debounce(() => undefined, Number.POSITIVE_INFINITY)).toThrow(
      TypeError
    );
    expect(() => debounce(() => undefined, NaN)).toThrow(TypeError);
  });

  it('uses DEFAULT_WAIT_MS when wait_ms is omitted', () => {
    const fn = jest.fn();
    const d = debounce(fn);
    d('hello');
    jest.advanceTimersByTime(DEFAULT_WAIT_MS - 1);
    expect(fn).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('hello');
  });

  it('accepts wait_ms exactly equal to MAX_WAIT_MS', () => {
    const fn = jest.fn();
    expect(() => debounce(fn, MAX_WAIT_MS)).not.toThrow();
  });

  it('timer restarts on each call (last call determines firing time)', () => {
    const fn = jest.fn();
    const d = debounce(fn, 100);
    d('a');
    jest.advanceTimersByTime(80);
    d('b');
    jest.advanceTimersByTime(80);
    expect(fn).not.toHaveBeenCalled();
    jest.advanceTimersByTime(20);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('b');
  });
});
