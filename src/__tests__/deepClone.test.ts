import { deepClone } from '../utils/deepClone';

describe('deepClone', () => {
  it('returns primitives as-is', () => {
    expect(deepClone(42)).toBe(42);
    expect(deepClone('hello')).toBe('hello');
    expect(deepClone(true)).toBe(true);
    expect(deepClone(null)).toBeNull();
    expect(deepClone(undefined)).toBeUndefined();
    const symbol = Symbol('primitive');
    expect(deepClone(symbol)).toBe(symbol);
  });

  it('deeply clones nested objects', () => {
    const original = { a: { b: { c: 1 } }, arr: [1, 2, { d: 4 }] };
    const cloned = deepClone(original);

    expect(cloned).not.toBe(original);
    expect(cloned).toEqual(original);
    expect(cloned.a).not.toBe(original.a);
    expect(cloned.a.b).not.toBe(original.a.b);
    expect(cloned.arr).not.toBe(original.arr);
    expect(cloned.arr[2]).not.toBe(original.arr[2]);
  });

  it('deeply clones arrays', () => {
    const original = [1, { a: 2 }, [3, 4]];
    const cloned = deepClone(original);

    expect(cloned).not.toBe(original);
    expect(cloned).toEqual(original);
    expect(cloned[1]).not.toBe(original[1]);
    expect(cloned[2]).not.toBe(original[2]);
  });

  it('clones Date instances', () => {
    const original = new Date();
    const cloned = deepClone(original);

    expect(cloned).not.toBe(original);
    expect(cloned.getTime()).toBe(original.getTime());
  });

  it('clones Map instances', () => {
    const key = { id: 1 };
    const value = { label: 'value' };
    const original = new Map([[key, value]]);
    const cloned = deepClone(original);

    expect(cloned).not.toBe(original);
    expect(cloned).toBeInstanceOf(Map);
    expect(cloned.size).toBe(1);

    const [[clonedKey, clonedValue]] = Array.from(cloned.entries());
    expect(clonedKey).not.toBe(key);
    expect(clonedValue).not.toBe(value);
    expect(clonedKey).toEqual(key);
    expect(clonedValue).toEqual(value);
  });

  it('clones Set instances', () => {
    const value = { id: 1 };
    const original = new Set([value]);
    const cloned = deepClone(original);

    expect(cloned).not.toBe(original);
    expect(cloned).toBeInstanceOf(Set);
    expect(cloned.size).toBe(1);

    const [clonedValue] = Array.from(cloned.values());
    expect(clonedValue).not.toBe(value);
    expect(clonedValue).toEqual(value);
  });

  it('clones RegExp instances including lastIndex', () => {
    const original = /test/gi;
    original.lastIndex = 2;
    const cloned = deepClone(original);

    expect(cloned).not.toBe(original);
    expect(cloned.source).toBe(original.source);
    expect(cloned.flags).toBe(original.flags);
    expect(cloned.lastIndex).toBe(original.lastIndex);
  });

  it('preserves cyclic references', () => {
    const original: any = { name: 'root' };
    original.self = original;
    original.child = { parent: original };

    const cloned = deepClone(original);

    expect(cloned).not.toBe(original);
    expect(cloned.name).toBe('root');
    expect(cloned.self).toBe(cloned);
    expect(cloned.child).not.toBe(original.child);
    expect(cloned.child.parent).toBe(cloned);
  });

  it('respects the max depth option', () => {
    const original = {
      level1: {
        level2: {
          level3: {
            level4: {
              level5: {
                value: 'end',
              },
            },
          },
        },
      },
    };

    expect(() => deepClone(original, { max_depth: 3 })).toThrow(RangeError);
    expect(() => deepClone(original, { max_depth: 4 })).toThrow(RangeError);

    const cloned = deepClone(original, { max_depth: 5 });
    expect(cloned).toEqual(original);
  });

  it('returns class instances by reference', () => {
    class CustomClass {
      constructor(public value: number) {}
    }

    const instance = new CustomClass(5);
    const container = { instance };
    const cloned = deepClone(container);

    expect(cloned).not.toBe(container);
    expect(cloned.instance).toBe(instance);
  });
});
