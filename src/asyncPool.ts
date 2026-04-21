/**
 * Default upper bound on the number of workers that may be in-flight
 * concurrently. Overridable via AsyncPoolOptions.concurrency.
 */
export const MAX_CONCURRENCY = 5;

export interface AsyncPoolOptions {
  /** Maximum number of concurrent in-flight workers. Defaults to MAX_CONCURRENCY. */
  concurrency?: number;
  /**
   * When true (default), the first rejection aborts the pool: pending workers
   * are cancelled via the internal AbortController and the returned promise
   * rejects with that error. When false, the pool waits for every worker to
   * settle and returns a PromiseSettledResult<R>[].
   */
  fail_fast?: boolean;
  /** Optional external AbortSignal. Aborting it cancels the pool. */
  signal?: AbortSignal;
}

export type AsyncPoolWorker<T, R> = (
  item: T,
  signal: AbortSignal,
) => Promise<R>;

// Overloads: the return type depends on fail_fast.
export function asyncPool<T, R>(
  items: T[],
  worker: AsyncPoolWorker<T, R>,
  options?: AsyncPoolOptions & { fail_fast?: true },
): Promise<R[]>;
export function asyncPool<T, R>(
  items: T[],
  worker: AsyncPoolWorker<T, R>,
  options: AsyncPoolOptions & { fail_fast: false },
): Promise<PromiseSettledResult<R>[]>;
export function asyncPool<T, R>(
  items: T[],
  worker: AsyncPoolWorker<T, R>,
  options?: AsyncPoolOptions,
): Promise<R[] | PromiseSettledResult<R>[]>;
export function asyncPool<T, R>(
  items: T[],
  worker: AsyncPoolWorker<T, R>,
  options: AsyncPoolOptions = {},
): Promise<R[] | PromiseSettledResult<R>[]> {
  const concurrency = Math.max(1, options.concurrency ?? MAX_CONCURRENCY);
  const failFast = options.fail_fast ?? true;
  const externalSignal = options.signal;

  // Empty input: resolve immediately without calling worker.
  if (items.length === 0) {
    return Promise.resolve(failFast ? ([] as R[]) : ([] as PromiseSettledResult<R>[]));
  }

  // Pre-aborted external signal: reject immediately.
  if (externalSignal?.aborted) {
    return Promise.reject(getAbortReason(externalSignal));
  }

  return new Promise<R[] | PromiseSettledResult<R>[]>((resolve, reject) => {
    const internalController = new AbortController();
    const internalSignal = internalController.signal;

    const results: R[] = new Array(items.length);
    const settled: PromiseSettledResult<R>[] = new Array(items.length);

    let nextIndex = 0;
    let completed = 0;
    let inFlight = 0;
    let aborted = false;
    let settlement: { kind: "ok" } | { kind: "err"; error: unknown } | null = null;

    const onExternalAbort = () => {
      const reason = getAbortReason(externalSignal!);
      abortPool(reason);
      if (!settlement) {
        settlement = { kind: "err", error: reason };
      }
      maybeFinish();
    };

    if (externalSignal) {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }

    const cleanup = () => {
      if (externalSignal) {
        externalSignal.removeEventListener("abort", onExternalAbort);
      }
    };

    function abortPool(reason: unknown) {
      if (aborted) return;
      aborted = true;
      try {
        internalController.abort(reason);
      } catch {
        /* ignore */
      }
    }

    function maybeFinish() {
      if (completed !== items.length && !(aborted && inFlight === 0)) {
        // Still work outstanding.
        return;
      }
      cleanup();
      if (settlement && settlement.kind === "err") {
        reject(settlement.error);
        return;
      }
      if (failFast) {
        resolve(results);
      } else {
        resolve(settled);
      }
    }

    function launchNext() {
      if (aborted) {
        if (inFlight === 0) maybeFinish();
        return;
      }
      while (inFlight < concurrency && nextIndex < items.length && !aborted) {
        const currentIndex = nextIndex++;
        inFlight++;
        Promise.resolve()
          .then(() => worker(items[currentIndex], internalSignal))
          .then(
            (value) => {
              if (!failFast) {
                settled[currentIndex] = { status: "fulfilled", value };
              }
              results[currentIndex] = value;
            },
            (error) => {
              if (failFast) {
                if (!settlement) {
                  settlement = { kind: "err", error };
                }
                abortPool(error);
              } else {
                settled[currentIndex] = { status: "rejected", reason: error };
              }
            },
          )
          .then(() => {
            inFlight--;
            completed++;
            if (aborted) {
              maybeFinish();
            } else {
              launchNext();
            }
          });
      }
      if (nextIndex >= items.length && inFlight === 0) {
        maybeFinish();
      }
    }

    launchNext();
  });
}

function getAbortReason(signal: AbortSignal): unknown {
  const reason = (signal as AbortSignal & { reason?: unknown }).reason;
  if (reason !== undefined) return reason;
  return new DOMExceptionLike("Aborted", "AbortError");
}

// Minimal fallback when DOMException is unavailable (older Node).
class DOMExceptionLike extends Error {
  constructor(message: string, name: string) {
    super(message);
    this.name = name;
  }
}
