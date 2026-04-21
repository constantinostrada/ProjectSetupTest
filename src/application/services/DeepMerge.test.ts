import { deepMerge } from "./DeepMerge";

describe("deepMerge", () => {
  it("flat merge: { a: 1, b: 2 } ← { b: 3, c: 4 }", () => {
    const result = deepMerge({ a: 1, b: 2 }, { b: 3, c: 4 } as Partial<{
      a: number;
      b: number;
      c: number;
    }>);
    expect(result).toEqual({ a: 1, b: 3, c: 4 });
  });

  it("nested merge: { a: { x: 1 } } ← { a: { y: 2 } }", () => {
    const result = deepMerge(
      { a: { x: 1 } } as { a: { x?: number; y?: number } },
      { a: { y: 2 } }
    );
    expect(result).toEqual({ a: { x: 1, y: 2 } });
  });

  it('array replace (default): [1,2] ← [3] → [3]', () => {
    const result = deepMerge({ arr: [1, 2] }, { arr: [3] });
    expect(result.arr).toEqual([3]);
  });

  it('array concat: [1,2] ← [3] → [1,2,3]', () => {
    const result = deepMerge(
      { arr: [1, 2] },
      { arr: [3] },
      { array_strategy: "concat" }
    );
    expect(result.arr).toEqual([1, 2, 3]);
  });

  it('array unique: [1,2] ← [2,3] → [1,2,3]', () => {
    const result = deepMerge(
      { arr: [1, 2] },
      { arr: [2, 3] },
      { array_strategy: "unique" }
    );
    expect(result.arr).toEqual([1, 2, 3]);
  });

  it("undefined skip: { a: 1 } ← { a: undefined } → { a: 1 }", () => {
    const result = deepMerge({ a: 1 }, { a: undefined });
    expect(result).toEqual({ a: 1 });
  });

  it("null override: { a: 1 } ← { a: null } → { a: null }", () => {
    const result = deepMerge(
      { a: 1 } as { a: number | null },
      { a: null }
    );
    expect(result).toEqual({ a: null });
  });

  it("immutability: target is not mutated", () => {
    const target = { a: 1, nested: { x: 1 }, arr: [1, 2] };
    const snapshot = JSON.parse(JSON.stringify(target));
    deepMerge(target, { a: 2, nested: { x: 9 }, arr: [9] });
    expect(target).toEqual(snapshot);
  });

  it('array_strategy="unique" with objects throws TypeError', () => {
    expect(() =>
      deepMerge(
        { arr: [{ a: 1 }] as unknown[] },
        { arr: [{ b: 2 }] as unknown[] },
        { array_strategy: "unique" }
      )
    ).toThrow(TypeError);
  });

  it("circular reference in source throws TypeError", () => {
    const source: Record<string, unknown> = { a: 1 };
    source.self = source;
    expect(() => deepMerge({ a: 0 }, source as Partial<{ a: number }>)).toThrow(
      TypeError
    );
  });

  it("target not plain object throws TypeError", () => {
    expect(() => deepMerge([] as unknown as object, {})).toThrow(TypeError);
    expect(() => deepMerge(null as unknown as object, {})).toThrow(TypeError);
    expect(() => deepMerge(42 as unknown as object, {})).toThrow(TypeError);
  });

  it("invalid array_strategy throws TypeError", () => {
    expect(() =>
      deepMerge({ a: 1 }, { a: 2 }, {
        array_strategy: "invalid" as unknown as "replace",
      })
    ).toThrow(TypeError);
  });

  it("type mismatch: source primitive overrides target object", () => {
    const result = deepMerge(
      { a: { x: 1 } } as { a: unknown },
      { a: 5 as unknown }
    );
    expect(result).toEqual({ a: 5 });
  });

  it("Date is treated as primitive (overwrite)", () => {
    const d1 = new Date(2020, 0, 1);
    const d2 = new Date(2025, 0, 1);
    const result = deepMerge({ d: d1 }, { d: d2 });
    expect(result.d).toBe(d2);
  });
});
