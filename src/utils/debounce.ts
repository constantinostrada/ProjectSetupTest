/**
 * Debounce utility with leading/trailing options and cancel/flush support.
 */

export interface DebounceOptions {
  leading?: boolean;
  trailing?: boolean;
  max_wait_ms?: number;
}

export interface DebouncedFunction<T extends (...args: any[]) => any> {
  (...args: Parameters<T>): ReturnType<T> | undefined;
  cancel(): void;
  flush(): ReturnType<T> | undefined;
  pending(): boolean;
}

// Named constants for defaults
export const DEFAULT_WAIT_MS = 0;
export const DEFAULT_LEADING = false;
export const DEFAULT_TRAILING = true;

/**
 * Creates a debounced function that delays invoking `fn` until after `wait_ms`
 * milliseconds have elapsed since the last time it was invoked.
 *
 * @param fn The function to debounce.
 * @param wait_ms The number of milliseconds to delay. Defaults to DEFAULT_WAIT_MS.
 * @param options Configuration options.
 * @returns Debounced function with .cancel() and .flush() methods.
 */
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  wait_ms: number = DEFAULT_WAIT_MS,
  options: DebounceOptions = {}
): DebouncedFunction<T> {
  const leading = options.leading ?? DEFAULT_LEADING;
  const trailing = options.trailing ?? DEFAULT_TRAILING;
  const max_wait_ms = options.max_wait_ms;
  const has_max_wait = typeof max_wait_ms === 'number' && max_wait_ms >= 0;

  let timer_id: ReturnType<typeof setTimeout> | undefined;
  let max_timer_id: ReturnType<typeof setTimeout> | undefined;
  let last_args: Parameters<T> | undefined;
  let last_this: unknown;
  let last_call_time: number | undefined;
  let last_invoke_time: number = 0;
  let result: ReturnType<T> | undefined;

  function invoke(time: number): ReturnType<T> | undefined {
    const args = last_args as Parameters<T>;
    const ctx = last_this;
    last_args = undefined;
    last_this = undefined;
    last_invoke_time = time;
    result = fn.apply(ctx, args) as ReturnType<T>;
    return result;
  }

  function clear_timers(): void {
    if (timer_id !== undefined) {
      clearTimeout(timer_id);
      timer_id = undefined;
    }
    if (max_timer_id !== undefined) {
      clearTimeout(max_timer_id);
      max_timer_id = undefined;
    }
  }

  function trailing_edge(time: number): ReturnType<T> | undefined {
    clear_timers();
    if (trailing && last_args !== undefined) {
      return invoke(time);
    }
    last_args = undefined;
    last_this = undefined;
    return result;
  }

  function on_timer_expired(): void {
    const time = Date.now();
    trailing_edge(time);
  }

  function on_max_wait_expired(): void {
    const time = Date.now();
    if (last_args !== undefined) {
      clear_timers();
      invoke(time);
    }
  }

  function debounced(this: unknown, ...args: Parameters<T>): ReturnType<T> | undefined {
    const time = Date.now();
    const is_first_call = timer_id === undefined && max_timer_id === undefined;

    last_args = args;
    last_this = this;
    last_call_time = time;

    if (is_first_call && leading) {
      last_invoke_time = time;
      result = fn.apply(this, args) as ReturnType<T>;
      // Clear pending args since we've invoked on leading edge
      last_args = undefined;
      last_this = undefined;
    }

    // Reset the trailing timer
    if (timer_id !== undefined) {
      clearTimeout(timer_id);
    }
    timer_id = setTimeout(on_timer_expired, wait_ms);

    // Set up max wait timer if configured and not already running
    if (has_max_wait && max_timer_id === undefined) {
      const elapsed = time - last_invoke_time;
      const remaining = Math.max(0, (max_wait_ms as number) - elapsed);
      max_timer_id = setTimeout(on_max_wait_expired, remaining);
    }

    return result;
  }

  debounced.cancel = function cancel(): void {
    clear_timers();
    last_args = undefined;
    last_this = undefined;
    last_call_time = undefined;
    last_invoke_time = 0;
  };

  debounced.flush = function flush(): ReturnType<T> | undefined {
    if (timer_id === undefined && max_timer_id === undefined) {
      return result;
    }
    return trailing_edge(Date.now());
  };

  debounced.pending = function pending(): boolean {
    return timer_id !== undefined || max_timer_id !== undefined;
  };

  return debounced as DebouncedFunction<T>;
}

export default debounce;
