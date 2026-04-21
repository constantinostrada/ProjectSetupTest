import { MAX_DEPTH, QsValue } from "./QsTypes";

function decode(s: string): string {
  // Replace + with space first, then decodeURIComponent for %XX
  const replaced = s.replace(/\+/g, " ");
  try {
    return decodeURIComponent(replaced);
  } catch {
    return replaced;
  }
}

function parseKeyPath(key: string): string[] {
  // a[b][c] -> ["a", "b", "c"]
  const parts: string[] = [];
  const firstBracket = key.indexOf("[");
  if (firstBracket === -1) {
    parts.push(key);
    return parts;
  }
  parts.push(key.substring(0, firstBracket));
  const rest = key.substring(firstBracket);
  const re = /\[([^\]]*)\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(rest)) !== null) {
    parts.push(m[1]);
  }
  return parts;
}

function isIndex(s: string): boolean {
  return /^\d+$/.test(s);
}

function assignPath(
  root: Record<string, QsValue>,
  path: string[],
  value: string
): void {
  if (path.length > MAX_DEPTH) {
    throw new TypeError(`Query string depth exceeds MAX_DEPTH (${MAX_DEPTH})`);
  }

  // decode each path segment (key may be encoded too)
  const decodedPath = path.map((p) => decode(p));

  let cursor: any = root;

  for (let i = 0; i < decodedPath.length; i++) {
    const seg = decodedPath[i];
    const isLast = i === decodedPath.length - 1;
    const nextSeg = isLast ? null : decodedPath[i + 1];

    if (isLast) {
      // Assigning value here
      if (seg === "") {
        // push to array (brackets [])
        if (!Array.isArray(cursor)) {
          // shouldn't generally happen; ignore if not array
          return;
        }
        cursor.push(value);
        return;
      }

      if (Array.isArray(cursor)) {
        if (isIndex(seg)) {
          cursor[parseInt(seg, 10)] = value;
        } else {
          cursor.push(value);
        }
        return;
      }

      // cursor is object
      if (cursor[seg] === undefined) {
        cursor[seg] = value;
      } else if (Array.isArray(cursor[seg])) {
        cursor[seg].push(value);
      } else if (typeof cursor[seg] === "string") {
        cursor[seg] = [cursor[seg], value];
      } else {
        // existing object — conflict; overwrite
        cursor[seg] = value;
      }
      return;
    }

    // Not last: ensure container exists
    const nextIsIndexOrEmpty = nextSeg === "" || (nextSeg !== null && isIndex(nextSeg));

    if (Array.isArray(cursor)) {
      const idx = isIndex(seg) ? parseInt(seg, 10) : cursor.length;
      if (cursor[idx] === undefined) {
        cursor[idx] = nextIsIndexOrEmpty ? [] : {};
      }
      cursor = cursor[idx];
    } else {
      if (cursor[seg] === undefined) {
        cursor[seg] = nextIsIndexOrEmpty ? [] : {};
      }
      cursor = cursor[seg];
    }
  }
}

export function parse(input: string): Record<string, QsValue> {
  if (input === undefined || input === null || input === "") return {};

  let s = input;
  if (s.startsWith("?")) s = s.substring(1);
  if (s === "") return {};

  const result: Record<string, QsValue> = {};

  const pairs = s.split("&");
  for (const pair of pairs) {
    if (pair === "") continue;
    const eqIdx = pair.indexOf("=");
    let rawKey: string;
    let rawValue: string;
    if (eqIdx === -1) {
      rawKey = pair;
      rawValue = "";
    } else {
      rawKey = pair.substring(0, eqIdx);
      rawValue = pair.substring(eqIdx + 1);
    }

    if (rawKey === "") continue;

    const path = parseKeyPath(rawKey);

    if (path.length > MAX_DEPTH) {
      throw new TypeError(`Query string depth exceeds MAX_DEPTH (${MAX_DEPTH})`);
    }

    const value = decode(rawValue);
    assignPath(result, path, value);
  }

  return result;
}
