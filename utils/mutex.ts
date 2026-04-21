export interface Mutex {
  acquire(signal?: AbortSignal): Promise<() => void>;
  isLocked(): boolean;
}

interface Waiter {
  resolve: (release: () => void) => void;
  reject: (reason?: unknown) => void;
  signal?: AbortSignal;
  onAbort?: () => void;
}

export function createMutex(): Mutex {
  let locked = false;
  const queue: Waiter[] = [];

  const makeRelease = (): (() => void) => {
    let released = false;
    return () => {
      if (released) {
        throw new Error(
          "Mutex release() called more than once. A release function must only be invoked exactly once."
        );
      }
      released = true;
      dispatchNext();
    };
  };

  const dispatchNext = () => {
    // Find next non-aborted waiter (aborted ones are removed on abort, but guard anyway).
    const next = queue.shift();
    if (!next) {
      locked = false;
      return;
    }
    if (next.signal && next.onAbort) {
      next.signal.removeEventListener("abort", next.onAbort);
    }
    // Lock stays true; hand ownership to next waiter.
    locked = true;
    next.resolve(makeRelease());
  };

  function acquire(signal?: AbortSignal): Promise<() => void> {
    if (signal?.aborted) {
      return Promise.reject(signal.reason);
    }

    return new Promise<() => void>((resolve, reject) => {
      const waiter: Waiter = { resolve, reject, signal };

      if (signal) {
        waiter.onAbort = () => {
          const idx = queue.indexOf(waiter);
          if (idx !== -1) {
            queue.splice(idx, 1);
            reject(signal.reason);
          }
          // If not in queue, it already holds the lock — abort is a no-op.
        };
        signal.addEventListener("abort", waiter.onAbort);
      }

      if (!locked) {
        locked = true;
        if (waiter.signal && waiter.onAbort) {
          waiter.signal.removeEventListener("abort", waiter.onAbort);
        }
        resolve(makeRelease());
        return;
      }

      queue.push(waiter);
    });
  }

  return {
    acquire,
    isLocked: () => locked,
  };
}

export async function withMutex<T>(
  mutex: Mutex,
  fn: () => Promise<T>
): Promise<T> {
  const release = await mutex.acquire();
  try {
    return await fn();
  } finally {
    release();
  }
}
