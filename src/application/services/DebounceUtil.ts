export const DEFAULT_WAIT_MS = 250;
export const MAX_WAIT_MS = 10_000;

export interface DebouncedFn<A extends unknown[]> {
  (...args: A): void;
  cancel(): void;
  flush(): void;
  pending(): boolean;
}

export function debounce<A extends unknown[]>(
  fn: (...args: A) => void,
  wait_ms: number = DEFAULT_WAIT_MS
): DebouncedFn<A> {
  if (typeof fn !== 'function') {
    throw new TypeError('debounce: fn must be a function');
  }
  if (
    typeof wait_ms !== 'number' ||
    !Number.isFinite(wait_ms) ||
    wait_ms <= 0 ||
    wait_ms > MAX_WAIT_MS
  ) {
    throw new TypeError(
      `debounce: wait_ms must be a finite number in (0, ${MAX_WAIT_MS}]`
    );
  }

  let timer: ReturnType<typeof setTimeout> | null = null;
  let lastArgs: A | null = null;

  const invoke = (): void => {
    const args = lastArgs;
    lastArgs = null;
    timer = null;
    if (args) {
      fn(...args);
    }
  };

  const debounced = ((...args: A): void => {
    lastArgs = args;
    if (timer !== null) {
      clearTimeout(timer);
    }
    timer = setTimeout(invoke, wait_ms);
  }) as DebouncedFn<A>;

  debounced.cancel = (): void => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    lastArgs = null;
  };

  debounced.flush = (): void => {
    if (timer !== null) {
      clearTimeout(timer);
      const args = lastArgs;
      timer = null;
      lastArgs = null;
      if (args) {
        fn(...args);
      }
    }
  };

  debounced.pending = (): boolean => timer !== null;

  return debounced;
}
