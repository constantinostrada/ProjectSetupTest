/**
 * Retry utility with exponential backoff and jitter.
 *
 * Backoff formula: min(base_delay_ms * 2^(attempt-1), max_delay_ms) with jitter applied.
 */

export const DEFAULT_MAX_ATTEMPTS = 3;
export const DEFAULT_BASE_DELAY_MS = 100;
export const DEFAULT_MAX_DELAY_MS = 30_000;
export const DEFAULT_JITTER: JitterStrategy = 'full';

export type JitterStrategy = 'full' | 'equal' | 'none';

export interface RetryOptions {
  /** Maximum number of attempts (including the first). Defaults to DEFAULT_MAX_ATTEMPTS. */
  max_attempts?: number;
  /** Base delay in ms used in the exponential formula. Defaults to DEFAULT_BASE_DELAY_MS. */
  base_delay_ms?: number;
  /** Maximum delay cap in ms. Defaults to DEFAULT_MAX_DELAY_MS. */
  max_delay_ms?: number;
  /** Jitter strategy: 'full' (default), 'equal', or 'none'. */
  jitter?: JitterStrategy;
  /** Optional predicate; if returns false retrying stops immediately and the error is thrown. */
  shouldRetry?: (error: unknown, attempt: number) => boolean;
  /** Optional abort signal; if aborted mid-wait rejects with signal.reason and does NOT call fn again. */
  signal?: AbortSignal;
  /** Override Math.random for deterministic tests. */
  random?: () => number;
}

/**
 * Computes the raw backoff delay for a given attempt number (1-indexed).
 * Formula: min(base_delay_ms * 2^(attempt-1), max_delay_ms)
 */
export function computeBackoff(
  attempt: number,
  base_delay_ms: number,
  max_delay_ms: number,
): number {
  const safeAttempt = Math.max(1, attempt);
  const exp = base_delay_ms * Math.pow(2, safeAttempt - 1);
  return Math.min(exp, max_delay_ms);
}

/**
 * Applies jitter to a raw delay.
 * - 'full':  random in [0, raw]
 * - 'equal': raw/2 + random in [0, raw/2]  => [raw/2, raw]
 * - 'none':  raw
 */
export function applyJitter(
  raw: number,
  strategy: JitterStrategy = DEFAULT_JITTER,
  random: () => number = Math.random,
): number {
  if (raw <= 0) return 0;
  switch (strategy) {
    case 'none':
      return raw;
    case 'equal':
      return raw / 2 + random() * (raw / 2);
    case 'full':
    default:
      return random() * raw;
  }
}

/**
 * Sleep that is abort-aware. Rejects with signal.reason if aborted.
 */
export function abortableSleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? new Error('Aborted'));
      return;
    }

    let onAbort: (() => void) | null = null;

    const timer = setTimeout(() => {
      if (signal && onAbort) signal.removeEventListener('abort', onAbort);
      resolve();
    }, Math.max(0, ms));

    if (signal) {
      onAbort = () => {
        clearTimeout(timer);
        signal.removeEventListener('abort', onAbort!);
        reject(signal.reason ?? new Error('Aborted'));
      };
      signal.addEventListener('abort', onAbort);
    }
  });
}

/**
 * Retry an async function with exponential backoff and jitter.
 */
export async function retry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const max_attempts = Math.max(1, options.max_attempts ?? DEFAULT_MAX_ATTEMPTS);
  const base_delay_ms = Math.max(0, options.base_delay_ms ?? DEFAULT_BASE_DELAY_MS);
  const max_delay_ms = Math.max(0, options.max_delay_ms ?? DEFAULT_MAX_DELAY_MS);
  const jitter: JitterStrategy = options.jitter ?? DEFAULT_JITTER;
  const random = options.random ?? Math.random;
  const { shouldRetry, signal } = options;

  let lastError: unknown;

  for (let attempt = 1; attempt <= max_attempts; attempt++) {
    if (signal?.aborted) {
      throw signal.reason ?? new Error('Aborted');
    }

    try {
      return await fn();
    } catch (err) {
      lastError = err;

      if (shouldRetry && !shouldRetry(err, attempt)) {
        throw err;
      }

      if (attempt >= max_attempts) {
        throw err;
      }

      const raw = computeBackoff(attempt, base_delay_ms, max_delay_ms);
      const delay = applyJitter(raw, jitter, random);

      await abortableSleep(delay, signal);
    }
  }

  // Unreachable, but satisfies TS control-flow analysis.
  throw lastError;
}

export default retry;
