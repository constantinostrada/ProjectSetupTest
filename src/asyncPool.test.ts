import { asyncPool, MAX_CONCURRENCY, AsyncPoolOptions } from "./asyncPool";

// Helper: a manually resolvable deferred.
function deferred<T>() {
  let resolve!: (v: T | PromiseLike<T>) => void;
  let reject!: (r?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

// Flush pending microtasks.
const flush = () => new Promise<void>((r) => setImmediate(r));

describe("asyncPool", () => {
  it("exports a default MAX_CONCURRENCY constant", () => {
    expect(typeof MAX_CONCURRENCY).toBe("number");
    expect(MAX_CONCURRENCY).toBe(5);
  });

  it("resolves with [] for empty input without invoking worker", async () => {
    const worker = jest.fn();
    const out = await asyncPool([], worker as any);
    expect(out).toEqual([]);
    expect(worker).not.toHaveBeenCalled();
  });

  it("preserves input order regardless of completion order", async () => {
    const delays = [40, 10, 30, 5, 20];
    const result = await asyncPool(
      delays,
      (ms) => new Promise<number>((res) => setTimeout(() => res(ms * 2), ms)),
      { concurrency: 2 },
    );
    expect(result).toEqual(delays.map((d) => d * 2));
  });

  it("respects the concurrency cap", async () => {
    const concurrency = 3;
    const total = 10;
    let inFlight = 0;
    let maxInFlight = 0;
    const deferreds = Array.from({ length: total }, () => deferred<number>());

    const promise = asyncPool(
      Array.from({ length: total }, (_, i) => i),
      async (i) => {
        inFlight++;
        maxInFlight = Math.max(maxInFlight, inFlight);
        try {
          return await deferreds[i].promise;
        } finally {
          inFlight--;
        }
      },
      { concurrency },
    );

    await flush();
    expect(inFlight).toBe(concurrency);

    // Resolve in arbitrary order.
    for (let i = total - 1; i >= 0; i--) {
      deferreds[i].resolve(i * 10);
      await flush();
    }

    const out = await promise;
    expect(out).toEqual(Array.from({ length: total }, (_, i) => i * 10));
    expect(maxInFlight).toBeLessThanOrEqual(concurrency);
  });

  it("fail-fast: first rejection aborts pending workers and rejects", async () => {
    const seen: number[] = [];
    const aborts: number[] = [];

    const promise = asyncPool(
      [1, 2, 3, 4, 5],
      (n, signal) =>
        new Promise<number>((res, rej) => {
          seen.push(n);
          signal.addEventListener("abort", () => {
            aborts.push(n);
            rej(new Error(`aborted-${n}`));
          });
          if (n === 2) {
            setTimeout(() => rej(new Error("boom")), 5);
          } else {
            // Long-running — will be aborted.
            setTimeout(() => res(n), 1000);
          }
        }),
      { concurrency: 2 },
    );

    await expect(promise).rejects.toThrow("boom");
    // At least one pending worker should have received abort.
    expect(aborts.length).toBeGreaterThan(0);
  });

  it("non-fail-fast: waits for all and returns PromiseSettledResult[]", async () => {
    const out = await asyncPool(
      [1, 2, 3, 4],
      async (n) => {
        if (n % 2 === 0) throw new Error(`fail-${n}`);
        return n * 10;
      },
      { fail_fast: false, concurrency: 2 },
    );

    expect(out).toHaveLength(4);
    expect(out[0]).toEqual({ status: "fulfilled", value: 10 });
    expect(out[1]).toEqual({ status: "rejected", reason: new Error("fail-2") });
    expect(out[2]).toEqual({ status: "fulfilled", value: 30 });
    expect(out[3]).toEqual({ status: "rejected", reason: new Error("fail-4") });
  });

  it("external signal aborted before start rejects immediately", async () => {
    const ac = new AbortController();
    ac.abort(new Error("pre-abort"));
    const worker = jest.fn();

    await expect(
      asyncPool([1, 2, 3], worker as any, { signal: ac.signal } as AsyncPoolOptions),
    ).rejects.toThrow("pre-abort");
    expect(worker).not.toHaveBeenCalled();
  });

  it("external signal abort mid-run cancels pending workers and rejects", async () => {
    const ac = new AbortController();
    const abortsSeen: number[] = [];
    const promise = asyncPool(
      [1, 2, 3, 4, 5],
      (n, signal) =>
        new Promise<number>((res, rej) => {
          signal.addEventListener("abort", () => {
            abortsSeen.push(n);
            rej(signal.reason);
          });
          setTimeout(() => res(n), 1000);
        }),
      { concurrency: 2, signal: ac.signal },
    );

    await flush();
    ac.abort(new Error("mid-abort"));

    await expect(promise).rejects.toThrow("mid-abort");
    expect(abortsSeen.length).toBeGreaterThan(0);
  });

  it("concurrency defaults to MAX_CONCURRENCY when not provided", async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    const n = MAX_CONCURRENCY + 3;
    const deferreds = Array.from({ length: n }, () => deferred<number>());

    const promise = asyncPool(
      Array.from({ length: n }, (_, i) => i),
      async (i) => {
        inFlight++;
        maxInFlight = Math.max(maxInFlight, inFlight);
        try {
          return await deferreds[i].promise;
        } finally {
          inFlight--;
        }
      },
    );

    await flush();
    expect(maxInFlight).toBe(MAX_CONCURRENCY);

    deferreds.forEach((d, i) => d.resolve(i));
    await promise;
  });
});
