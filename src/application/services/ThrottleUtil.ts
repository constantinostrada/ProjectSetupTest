/**
 * Throttle utility with leading/trailing options.
 *
 * Pure utility, no I/O, no DI.
 */

export const DEFAULT_WAIT_MS = 200;
export const MAX_WAIT_MS = 10_000;

export interface ThrottleOptions {
  leading?: boolean;
  trailing?: boolean;
}

export interface ThrottledFn<A extends unknown[]> {
  (...args: A): void;
  cancel(): void;
  flush(): void;
}

export function throttle<A extends unknown[]>(
  fn: (...args: A) => void,
  wait_ms: number = DEFAULT_WAIT_MS,
  options?: ThrottleOptions
): ThrottledFn<A> {
  if (typeof fn !== 'function') {
    throw new TypeError('throttle: fn must be a function');
  }
  if (typeof wait_ms !== 'number' || !Number.isFinite(wait_ms)) {
    throw new TypeError('throttle: wait_ms must be a finite number');
  }
  if (wait_ms <= 0) {
    throw new TypeError('throttle: wait_ms must be > 0');
  }
  if (wait_ms > MAX_WAIT_MS) {
    throw new TypeError(`throttle: wait_ms must be <= ${MAX_WAIT_MS}`);
  }

  const leading = options?.leading ?? true;
  const trailing = options?.trailing ?? true;

  if (!leading && !trailing) {
    throw new TypeError('throttle: leading=false and trailing=false is a useless configuration');
  }

  let timer: ReturnType<typeof setTimeout> | null = null;
  let last_args: A | null = null;
  let in_window = false;

  const invoke = (args: A): void => {
    fn(...args);
  };

  const on_timeout = (): void => {
    timer = null;
    if (trailing && last_args !== null) {
      const args = last_args;
      last_args = null;
      invoke(args);
      // Start a new window after trailing call so subsequent calls behave correctly
      in_window = true;
      timer = setTimeout(on_timeout, wait_ms);
    } else {
      in_window = false;
      last_args = null;
    }
  };

  const throttled = ((...args: A): void => {
    if (!in_window) {
      // Entering a new window
      in_window = true;
      if (leading) {
        invoke(args);
      } else if (trailing) {
        // no leading: remember args for trailing
        last_args = args;
      }
      timer = setTimeout(on_timeout, wait_ms);
    } else {
      // Inside window
      if (trailing) {
        last_args = args;
      }
      // if trailing=false, ignore
    }
  }) as ThrottledFn<A>;

  throttled.cancel = (): void => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    last_args = null;
    in_window = false;
  };

  throttled.flush = (): void => {
    if (timer !== null && last_args !== null && trailing) {
      clearTimeout(timer);
      timer = null;
      const args = last_args;
      last_args = null;
      in_window = false;
      invoke(args);
    }
  };

  return throttled;
}
