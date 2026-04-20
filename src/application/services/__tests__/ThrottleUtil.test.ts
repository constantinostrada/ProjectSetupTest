import {
  throttle,
  DEFAULT_WAIT_MS,
  MAX_WAIT_MS,
} from '../ThrottleUtil';

describe('ThrottleUtil', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  test('exported constants have expected values', () => {
    expect(DEFAULT_WAIT_MS).toBe(200);
    expect(MAX_WAIT_MS).toBe(10_000);
  });

  test('leading only: 5 rapid calls -> fn called once with first args', () => {
    const fn = jest.fn();
    const t = throttle(fn, 100, { leading: true, trailing: false });

    t('a', 1);
    t('b', 2);
    t('c', 3);
    t('d', 4);
    t('e', 5);

    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('a', 1);

    jest.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  test('trailing only: 5 rapid calls + advance wait -> fn called once with last args', () => {
    const fn = jest.fn();
    const t = throttle(fn, 100, { leading: false, trailing: true });

    t('a', 1);
    t('b', 2);
    t('c', 3);
    t('d', 4);
    t('e', 5);

    expect(fn).not.toHaveBeenCalled();

    jest.advanceTimersByTime(100);

    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('e', 5);
  });

  test('leading+trailing (default): 5 rapid calls -> fn called twice (first and last)', () => {
    const fn = jest.fn();
    const t = throttle<[string, number]>(fn, 100);

    t('a', 1);
    t('b', 2);
    t('c', 3);
    t('d', 4);
    t('e', 5);

    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenNthCalledWith(1, 'a', 1);

    jest.advanceTimersByTime(100);

    expect(fn).toHaveBeenCalledTimes(2);
    expect(fn).toHaveBeenNthCalledWith(2, 'e', 5);
  });

  test('leading=false and trailing=false -> TypeError', () => {
    const fn = jest.fn();
    expect(() => throttle(fn, 100, { leading: false, trailing: false })).toThrow(TypeError);
  });

  test('wait_ms=0 -> TypeError', () => {
    const fn = jest.fn();
    expect(() => throttle(fn, 0)).toThrow(TypeError);
  });

  test('wait_ms=15_000 (above MAX_WAIT_MS) -> TypeError', () => {
    const fn = jest.fn();
    expect(() => throttle(fn, 15_000)).toThrow(TypeError);
  });

  test('cancel() before trailing fires -> fn not called for trailing', () => {
    const fn = jest.fn();
    const t = throttle(fn, 100, { leading: false, trailing: true });

    t('a', 1);
    t('b', 2);

    expect(fn).not.toHaveBeenCalled();

    t.cancel();

    jest.advanceTimersByTime(500);

    expect(fn).not.toHaveBeenCalled();
  });

  test('flush() with trailing pending -> fn called immediately with last args', () => {
    const fn = jest.fn();
    const t = throttle<[string]>(fn, 100, { leading: true, trailing: true });

    t('a');
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('a');

    t('b');
    t('c');

    // Trailing is pending; flush should fire immediately.
    t.flush();

    expect(fn).toHaveBeenCalledTimes(2);
    expect(fn).toHaveBeenNthCalledWith(2, 'c');

    // Advancing time should not produce extra calls.
    jest.advanceTimersByTime(200);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  test('default wait_ms is used when not provided', () => {
    const fn = jest.fn();
    const t = throttle<[number]>(fn);

    t(1);
    expect(fn).toHaveBeenCalledTimes(1);

    t(2);
    jest.advanceTimersByTime(DEFAULT_WAIT_MS);
    expect(fn).toHaveBeenCalledTimes(2);
    expect(fn).toHaveBeenNthCalledWith(2, 2);
  });
});
