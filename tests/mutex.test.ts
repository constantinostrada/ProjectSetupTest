import { createMutex, withMutex } from "../utils/mutex";

describe("Mutex", () => {
  test("sequential lock/release", async () => {
    const mutex = createMutex();
    expect(mutex.isLocked()).toBe(false);

    const release1 = await mutex.acquire();
    expect(mutex.isLocked()).toBe(true);

    release1();
    expect(mutex.isLocked()).toBe(false);

    const release2 = await mutex.acquire();
    expect(mutex.isLocked()).toBe(true);

    release2();
    expect(mutex.isLocked()).toBe(false);
  });

  test("FIFO with 3 waiters", async () => {
    const mutex = createMutex();
    const order: number[] = [];

    const release1 = await mutex.acquire();

    const waiter1 = mutex.acquire().then((release) => {
      order.push(1);
      release();
    });

    const waiter2 = mutex.acquire().then((release) => {
      order.push(2);
      release();
    });

    const waiter3 = mutex.acquire().then((release) => {
      order.push(3);
      release();
    });

    release1();

    await Promise.all([waiter1, waiter2, waiter3]);
    expect(order).toEqual([1, 2, 3]);
  });

  test("withMutex releases on throw", async () => {
    const mutex = createMutex();

    await expect(
      withMutex(mutex, async () => {
        throw new Error("Test error");
      })
    ).rejects.toThrow("Test error");

    expect(mutex.isLocked()).toBe(false);
  });

  test("withMutex returns value on success and releases", async () => {
    const mutex = createMutex();
    const result = await withMutex(mutex, async () => 42);
    expect(result).toBe(42);
    expect(mutex.isLocked()).toBe(false);
  });

  test("double-release throws descriptive error", async () => {
    const mutex = createMutex();

    const release = await mutex.acquire();
    release();

    expect(() => release()).toThrow(/release\(\) called more than once/i);
    expect(mutex.isLocked()).toBe(false);
  });

  test("double-release does NOT release next waiter twice", async () => {
    const mutex = createMutex();
    const release1 = await mutex.acquire();

    const acquired: number[] = [];
    const p2 = mutex.acquire().then((r) => {
      acquired.push(2);
      return r;
    });
    const p3 = mutex.acquire().then((r) => {
      acquired.push(3);
      return r;
    });

    release1();
    const r2 = await p2;
    // Second call to release1 must throw, not dispatch waiter3.
    expect(() => release1()).toThrow();
    // waiter3 should NOT have resolved yet.
    expect(acquired).toEqual([2]);

    r2();
    const r3 = await p3;
    expect(acquired).toEqual([2, 3]);
    r3();
    expect(mutex.isLocked()).toBe(false);
  });

  test("abort while queued rejects and preserves FIFO for others", async () => {
    const mutex = createMutex();
    const abortController = new AbortController();

    const release1 = await mutex.acquire();

    const order: string[] = [];
    const abortedPromise = mutex
      .acquire(abortController.signal)
      .catch((e) => {
        order.push("aborted");
        return e;
      });

    const p2 = mutex.acquire().then((r) => {
      order.push("b");
      r();
    });

    abortController.abort();
    await abortedPromise;

    release1();
    await p2;

    expect(order).toEqual(["aborted", "b"]);
    expect(mutex.isLocked()).toBe(false);
  });

  test("pre-aborted signal rejects immediately", async () => {
    const mutex = createMutex();
    const controller = new AbortController();
    controller.abort();
    await expect(mutex.acquire(controller.signal)).rejects.toBeDefined();
    expect(mutex.isLocked()).toBe(false);
  });

  test("abort while holding is no-op", async () => {
    const mutex = createMutex();
    const abortController = new AbortController();

    const release = await mutex.acquire(abortController.signal);
    expect(mutex.isLocked()).toBe(true);

    abortController.abort();

    // Still held — abort must not release or throw.
    expect(mutex.isLocked()).toBe(true);
    release();
    expect(mutex.isLocked()).toBe(false);
  });

  test("isLocked flips correctly", async () => {
    const mutex = createMutex();
    expect(mutex.isLocked()).toBe(false);

    const release = await mutex.acquire();
    expect(mutex.isLocked()).toBe(true);

    release();
    expect(mutex.isLocked()).toBe(false);

    const release2 = await mutex.acquire();
    expect(mutex.isLocked()).toBe(true);

    release2();
    expect(mutex.isLocked()).toBe(false);
  });

  test("acquire after full drain works (no leak)", async () => {
    const mutex = createMutex();
    for (let i = 0; i < 5; i++) {
      const r = await mutex.acquire();
      expect(mutex.isLocked()).toBe(true);
      r();
      expect(mutex.isLocked()).toBe(false);
    }
  });
});
