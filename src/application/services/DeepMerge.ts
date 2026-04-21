export const ARRAY_STRATEGIES = ["replace", "concat", "unique"] as const;

export type ArrayStrategy = typeof ARRAY_STRATEGIES[number];

export interface DeepMergeOptions {
  array_strategy?: ArrayStrategy;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object") return false;
  if (Array.isArray(value)) return false;
  if (value instanceof Date) return false;
  if (value instanceof RegExp) return false;
  if (value instanceof Map) return false;
  if (value instanceof Set) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function detectCircular(value: unknown, seen: WeakSet<object>): void {
  if (value === null || typeof value !== "object") return;
  if (value instanceof Date || value instanceof RegExp || value instanceof Map || value instanceof Set) return;
  if (seen.has(value as object)) {
    throw new TypeError("Circular reference detected");
  }
  seen.add(value as object);
  if (Array.isArray(value)) {
    for (const item of value) {
      detectCircular(item, seen);
    }
  } else if (isPlainObject(value)) {
    for (const key of Object.keys(value)) {
      detectCircular((value as Record<string, unknown>)[key], seen);
    }
  }
  seen.delete(value as object);
}

function mergeArrays(
  targetArr: unknown[],
  sourceArr: unknown[],
  strategy: ArrayStrategy
): unknown[] {
  if (strategy === "replace") {
    return [...sourceArr];
  }
  if (strategy === "concat") {
    return [...targetArr, ...sourceArr];
  }
  // unique
  const combined = [...targetArr, ...sourceArr];
  for (const item of combined) {
    if (item !== null && typeof item === "object") {
      throw new TypeError(
        'array_strategy="unique" does not support arrays of objects'
      );
    }
  }
  return Array.from(new Set(combined));
}

function mergeRecursive(
  target: Record<string, unknown>,
  source: Record<string, unknown>,
  strategy: ArrayStrategy
): Record<string, unknown> {
  const result: Record<string, unknown> = { ...target };

  for (const key of Object.keys(source)) {
    const sourceValue = source[key];
    const targetValue = target[key];

    if (sourceValue === undefined) {
      continue;
    }

    if (sourceValue === null) {
      result[key] = null;
      continue;
    }

    if (Array.isArray(sourceValue)) {
      if (Array.isArray(targetValue)) {
        result[key] = mergeArrays(targetValue, sourceValue, strategy);
      } else {
        result[key] = [...sourceValue];
      }
      continue;
    }

    if (isPlainObject(sourceValue)) {
      if (isPlainObject(targetValue)) {
        result[key] = mergeRecursive(targetValue, sourceValue, strategy);
      } else {
        // type mismatch or target missing — source wins, deep clone
        result[key] = mergeRecursive({}, sourceValue, strategy);
      }
      continue;
    }

    // primitives, Date, RegExp, Map, Set → overwrite
    result[key] = sourceValue;
  }

  return result;
}

export function deepMerge<T>(
  target: T,
  source: Partial<T>,
  opts?: DeepMergeOptions
): T {
  if (!isPlainObject(target)) {
    throw new TypeError("target must be a plain object");
  }

  const strategy: ArrayStrategy = opts?.array_strategy ?? "replace";
  if (!ARRAY_STRATEGIES.includes(strategy)) {
    throw new TypeError(
      `array_strategy must be one of ${ARRAY_STRATEGIES.join(", ")}`
    );
  }

  // Circular reference detection on source
  detectCircular(source, new WeakSet());

  if (source === undefined || source === null) {
    return { ...(target as Record<string, unknown>) } as T;
  }

  if (!isPlainObject(source)) {
    throw new TypeError("source must be a plain object");
  }

  return mergeRecursive(
    target as Record<string, unknown>,
    source as Record<string, unknown>,
    strategy
  ) as T;
}
