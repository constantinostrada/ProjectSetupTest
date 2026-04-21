import {
  TypedEventEmitter,
  MAX_LISTENERS_PER_EVENT,
  DEFAULT_PRIORITY,
} from "../EventEmitter";

interface TestEvents extends Record<string, unknown[]> {
  ping: [string];
  data: [number, string];
  empty: [];
}

describe("TypedEventEmitter", () => {
  let emitter: TypedEventEmitter<TestEvents>;

  beforeEach(() => {
    emitter = new TypedEventEmitter<TestEvents>();
  });

  it("exports constants", () => {
    expect(MAX_LISTENERS_PER_EVENT).toBe(100);
    expect(DEFAULT_PRIORITY).toBe(0);
  });

  it("emit with 0 handlers returns 0", () => {
    expect(emitter.emit("ping", "hello")).toBe(0);
  });

  it("on + emit invokes handler with correct args and returns 1", () => {
    const handler = jest.fn();
    emitter.on("data", handler);
    const result = emitter.emit("data", 42, "foo");
    expect(handler).toHaveBeenCalledWith(42, "foo");
    expect(result).toBe(1);
  });

  it("once: handler fires only once; second emit returns 0", () => {
    const handler = jest.fn();
    emitter.once("ping", handler);
    expect(emitter.emit("ping", "a")).toBe(1);
    expect(emitter.emit("ping", "b")).toBe(0);
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith("a");
  });

  it("off removes specific handler", () => {
    const h1 = jest.fn();
    const h2 = jest.fn();
    emitter.on("ping", h1);
    emitter.on("ping", h2);
    emitter.off("ping", h1);
    emitter.emit("ping", "x");
    expect(h1).not.toHaveBeenCalled();
    expect(h2).toHaveBeenCalledWith("x");
  });

  it("off is no-op when handler not registered", () => {
    const h = jest.fn();
    expect(() => emitter.off("ping", h)).not.toThrow();
  });

  it("priority: higher priority fires first", () => {
    const order: number[] = [];
    emitter.on("ping", () => order.push(0), { priority: 0 });
    emitter.on("ping", () => order.push(10), { priority: 10 });
    emitter.on("ping", () => order.push(5), { priority: 5 });
    emitter.emit("ping", "x");
    expect(order).toEqual([10, 5, 0]);
  });

  it("stable sort: same priority preserves registration order", () => {
    const order: string[] = [];
    emitter.on("ping", () => order.push("a"));
    emitter.on("ping", () => order.push("b"));
    emitter.on("ping", () => order.push("c"));
    emitter.emit("ping", "x");
    expect(order).toEqual(["a", "b", "c"]);
  });

  it("handler that throws: console.error called, others still run, emit returns successful count", () => {
    const errSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    const h1 = jest.fn(() => {
      throw new Error("boom");
    });
    const h2 = jest.fn();
    const h3 = jest.fn();
    emitter.on("ping", h1);
    emitter.on("ping", h2);
    emitter.on("ping", h3);
    const count = emitter.emit("ping", "x");
    expect(count).toBe(2);
    expect(h2).toHaveBeenCalled();
    expect(h3).toHaveBeenCalled();
    expect(errSpy).toHaveBeenCalled();
    errSpy.mockRestore();
  });

  it("unsubscribe fn returned by on removes the handler", () => {
    const h = jest.fn();
    const unsub = emitter.on("ping", h);
    unsub();
    emitter.emit("ping", "x");
    expect(h).not.toHaveBeenCalled();
  });

  it("unsubscribe fn returned by once removes the handler", () => {
    const h = jest.fn();
    const unsub = emitter.once("ping", h);
    unsub();
    emitter.emit("ping", "x");
    expect(h).not.toHaveBeenCalled();
  });

  it("throws TypeError when exceeding MAX_LISTENERS_PER_EVENT", () => {
    for (let i = 0; i < MAX_LISTENERS_PER_EVENT; i++) {
      emitter.on("ping", () => {});
    }
    expect(() => emitter.on("ping", () => {})).toThrow(TypeError);
  });

  it("listener_count returns correct count", () => {
    expect(emitter.listener_count("ping")).toBe(0);
    emitter.on("ping", () => {});
    emitter.on("ping", () => {});
    expect(emitter.listener_count("ping")).toBe(2);
  });

  it("clear(event) clears specific event", () => {
    emitter.on("ping", () => {});
    emitter.on("data", () => {});
    emitter.clear("ping");
    expect(emitter.listener_count("ping")).toBe(0);
    expect(emitter.listener_count("data")).toBe(1);
  });

  it("clear() without args clears all events", () => {
    emitter.on("ping", () => {});
    emitter.on("data", () => {});
    emitter.clear();
    expect(emitter.listener_count("ping")).toBe(0);
    expect(emitter.listener_count("data")).toBe(0);
  });

  it("throws TypeError when handler is not a function", () => {
    expect(() => emitter.on("ping", "nope" as unknown as () => void)).toThrow(
      TypeError
    );
  });

  it("throws TypeError when priority is not a finite number", () => {
    expect(() =>
      emitter.on("ping", () => {}, { priority: Infinity })
    ).toThrow(TypeError);
    expect(() =>
      emitter.on("ping", () => {}, { priority: NaN })
    ).toThrow(TypeError);
  });

  it("throws TypeError when event is not a string", () => {
    expect(() =>
      emitter.on(123 as unknown as keyof TestEvents, () => {})
    ).toThrow(TypeError);
  });

  it("once handler removed before invocation (no re-entrancy loop)", () => {
    let callCount = 0;
    const handler = (): void => {
      callCount++;
      if (callCount < 5) {
        emitter.emit("ping", "re");
      }
    };
    emitter.once("ping", handler);
    emitter.emit("ping", "start");
    expect(callCount).toBe(1);
  });
});
