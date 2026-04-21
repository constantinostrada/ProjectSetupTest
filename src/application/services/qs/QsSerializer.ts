import { ArrayFormat, QsValue } from "./QsTypes";

export interface SerializeOptions {
  array_format?: ArrayFormat;
  add_question_mark?: boolean;
  sort_keys?: boolean;
}

function encode(s: string): string {
  // encodeURIComponent handles reserved chars, spaces -> %20
  return encodeURIComponent(s);
}

function isPlainObject(v: unknown): v is Record<string, QsValue> {
  return (
    typeof v === "object" &&
    v !== null &&
    !Array.isArray(v) &&
    Object.getPrototypeOf(v) === Object.prototype
  );
}

function serializeValue(
  key: string,
  value: QsValue | undefined,
  arrayFormat: ArrayFormat,
  sortKeys: boolean
): string[] {
  if (value === undefined) return [];

  if (Array.isArray(value)) {
    if (value.length === 0) return [];
    switch (arrayFormat) {
      case "indices": {
        const out: string[] = [];
        value.forEach((v, i) => {
          if (v === undefined) return;
          out.push(...serializeValue(`${key}[${i}]`, v as QsValue, arrayFormat, sortKeys));
        });
        return out;
      }
      case "brackets": {
        const out: string[] = [];
        for (const v of value) {
          if (v === undefined) continue;
          if (typeof v === "string") {
            out.push(`${encode(key)}[]=${encode(v)}`);
          } else {
            out.push(...serializeValue(`${key}[]`, v as QsValue, arrayFormat, sortKeys));
          }
        }
        return out;
      }
      case "repeat": {
        const out: string[] = [];
        for (const v of value) {
          if (v === undefined) continue;
          if (typeof v === "string") {
            out.push(`${encode(key)}=${encode(v)}`);
          } else {
            out.push(...serializeValue(key, v as QsValue, arrayFormat, sortKeys));
          }
        }
        return out;
      }
      case "comma": {
        const parts: string[] = [];
        for (const v of value) {
          if (v === undefined) continue;
          if (typeof v === "string") {
            parts.push(encode(v));
          } else {
            // fallback: stringify nested (rare for comma)
            parts.push(encode(JSON.stringify(v)));
          }
        }
        return [`${encode(key)}=${parts.join(",")}`];
      }
    }
  }

  if (isPlainObject(value)) {
    const keys = Object.keys(value);
    if (sortKeys) keys.sort();
    const out: string[] = [];
    for (const k of keys) {
      const child = value[k];
      if (child === undefined) continue;
      out.push(...serializeValue(`${key}[${k}]`, child, arrayFormat, sortKeys));
    }
    return out;
  }

  // string
  return [`${encode(key)}=${encode(String(value))}`];
}

export function serialize(
  obj: Record<string, QsValue>,
  opts?: SerializeOptions
): string {
  const arrayFormat: ArrayFormat = opts?.array_format ?? "indices";
  const addQ = opts?.add_question_mark ?? false;
  const sortKeys = opts?.sort_keys ?? false;

  if (!obj || Object.keys(obj).length === 0) return "";

  const keys = Object.keys(obj);
  if (sortKeys) keys.sort();

  const parts: string[] = [];
  for (const k of keys) {
    const v = obj[k];
    if (v === undefined) continue;
    parts.push(...serializeValue(k, v, arrayFormat, sortKeys));
  }

  if (parts.length === 0) return "";

  const joined = parts.join("&");
  return addQ ? `?${joined}` : joined;
}
