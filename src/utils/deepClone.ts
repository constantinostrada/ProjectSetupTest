export const MAX_DEPTH = 100;

export interface DeepCloneOptions {
  max_depth?: number;
}

export function deepClone<T>(value: T, options: DeepCloneOptions = {}): T {
  const maxDepth = options.max_depth ?? MAX_DEPTH;

  if (typeof maxDepth !== 'number' || Number.isNaN(maxDepth) || maxDepth < 0) {
    throw new RangeError('deepClone max_depth option must be a non-negative number');
  }

  const seen = new WeakMap<object, any>();

  const clone = (input: any, depth: number): any => {
    if (typeof input !== 'object' || input === null) {
      return input;
    }

    if (depth > maxDepth) {
      throw new RangeError(`deepClone exceeded max depth of ${maxDepth}`);
    }

    if (seen.has(input)) {
      return seen.get(input);
    }

    if (input instanceof Date) {
      const result = new Date(input.getTime());
      seen.set(input, result);
      return result;
    }

    if (input instanceof RegExp) {
      const result = new RegExp(input.source, input.flags);
      result.lastIndex = input.lastIndex;
      seen.set(input, result);
      return result;
    }

    if (input instanceof Map) {
      const result = new Map();
      seen.set(input, result);
      input.forEach((mapValue, mapKey) => {
        const clonedKey = clone(mapKey, depth + 1);
        const clonedValue = clone(mapValue, depth + 1);
        result.set(clonedKey, clonedValue);
      });
      return result;
    }

    if (input instanceof Set) {
      const result = new Set();
      seen.set(input, result);
      input.forEach((setValue) => {
        const clonedValue = clone(setValue, depth + 1);
        result.add(clonedValue);
      });
      return result;
    }

    if (Array.isArray(input)) {
      const result: any[] = new Array(input.length);
      seen.set(input, result);
      for (let i = 0; i < input.length; i += 1) {
        result[i] = clone(input[i], depth + 1);
      }
      return result;
    }

    const prototype = Object.getPrototypeOf(input);
    if (prototype !== Object.prototype && prototype !== null) {
      // Non-plain objects (e.g., instances of custom classes) are returned by reference.
      return input;
    }

    const result: Record<PropertyKey, any> =
      prototype === null ? Object.create(null) : {};
    seen.set(input, result);

    for (const key of Object.keys(input)) {
      result[key] = clone((input as Record<string, any>)[key], depth + 1);
    }

    const symbols = Object.getOwnPropertySymbols(input);
    for (const symbol of symbols) {
      const descriptor = Object.getOwnPropertyDescriptor(input, symbol);
      if (descriptor?.enumerable) {
        result[symbol] = clone((input as Record<PropertyKey, any>)[symbol], depth + 1);
      }
    }

    return result;
  };

  return clone(value, 0);
}
