/**
 * RetryHelper - Pure utility for retrying async operations with
 * exponential backoff and jitter.
 */

export const DEFAULT_MAX_ATTEMPTS = 3;
export const INITIAL_DELAY_MS = 100;
export const MAX_DELAY_MS = 5000;
export const BACKOFF_FACTOR = 2;
export const JITTER_RATIO = 0.2;

export interface RetryOptions {
  max_attempts?: number;
  initial_delay_ms?: number;
  max_delay_ms?: number;
  backoff_factor?: number;
  jitter_ratio?: number;
  is_retryable?: (err: unknown) => boolean;
  on_retry?: (attempt: number, err: unknown, delay_ms: number) => void;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function validateOptions(opts: Required<Omit<RetryOptions, 'is_retryable' | 'on_retry'>>): void {
  const { max_attempts, initial_delay_ms, max_delay_ms, backoff_factor, jitter_ratio } = opts;

  if (!Number.isInteger(max_attempts) || max_attempts < 1) {
    throw new TypeError('max_attempts must be an integer >= 1');
  }
  if (!Number.isFinite(initial_delay_ms) || initial_delay_ms < 0) {
    throw new TypeError('initial_delay_ms must be a finite number >= 0');
  }
  if (!Number.isFinite(max_delay_ms) || max_delay_ms < 0) {
    throw new TypeError('max_delay_ms must be a finite number >= 0');
  }
  if (max_delay_ms < initial_delay_ms) {
    throw new TypeError('max_delay_ms must be >= initial_delay_ms');
  }
  if (!Number.isFinite(backoff_factor) || backoff_factor < 1) {
    throw new TypeError('backoff_factor must be a finite number >= 1');
  }
  if (!Number.isFinite(jitter_ratio) || jitter_ratio < 0 || jitter_ratio > 1) {
    throw new TypeError('jitter_ratio must be in [0, 1]');
  }
}

export function computeDelay(
  attempt: number,
  initial_delay_ms: number,
  max_delay_ms: number,
  backoff_factor: number,
  jitter_ratio: number,
  rand: () => number = Math.random,
): number {
  // attempt is 1-based: attempt=1 => first retry => exponent 0
  const raw = initial_delay_ms * Math.pow(backoff_factor, attempt - 1);
  const cap = Math.min(raw, max_delay_ms);
  // rand in [0,1) -> map to [-1, 1)
  const jitter = cap * jitter_ratio * (rand() * 2 - 1);
  return Math.max(0, Math.round(cap + jitter));
}

export function withRetry<T>(
  op: () => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const resolved = {
    max_attempts: options.max_attempts ?? DEFAULT_MAX_ATTEMPTS,
    initial_delay_ms: options.initial_delay_ms ?? INITIAL_DELAY_MS,
    max_delay_ms: options.max_delay_ms ?? MAX_DELAY_MS,
    backoff_factor: options.backoff_factor ?? BACKOFF_FACTOR,
    jitter_ratio: options.jitter_ratio ?? JITTER_RATIO,
  };

  // Sync validation - throws TypeError synchronously before returning a promise
  validateOptions(resolved);

  const { is_retryable, on_retry } = options;

  return (async () => {
    let lastError: unknown;

    for (let attempt = 1; attempt <= resolved.max_attempts; attempt++) {
      try {
        return await op();
      } catch (err) {
        lastError = err;

        // If not retryable, rethrow immediately
        if (is_retryable && !is_retryable(err)) {
          throw err;
        }

        // If this was the last attempt, rethrow
        if (attempt >= resolved.max_attempts) {
          throw err;
        }

        const delay = computeDelay(
          attempt,
          resolved.initial_delay_ms,
          resolved.max_delay_ms,
          resolved.backoff_factor,
          resolved.jitter_ratio,
        );

        if (on_retry) {
          on_retry(attempt, err, delay);
        }

        await sleep(delay);
      }
    }

    // Should never reach here, but TS needs it
    throw lastError;
  })();
}
