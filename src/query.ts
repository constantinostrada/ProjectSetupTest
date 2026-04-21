export const QUERY_SEPARATOR = '&';
export const PAIR_SEPARATOR = '=';

export interface ParseQueryOptions {
  query_separator?: string;
  pair_separator?: string;
  plus_is_space?: boolean;
}

export interface StringifyQueryOptions {
  query_separator?: string;
  pair_separator?: string;
  plus_is_space?: boolean;
}

function decodeComponent(value: string, plusIsSpace: boolean): string {
  const input = plusIsSpace ? value.replace(/\+/g, ' ') : value;
  try {
    return decodeURIComponent(input);
  } catch {
    return input;
  }
}

function encodeComponent(value: string, plusIsSpace: boolean): string {
  let encoded = encodeURIComponent(value).replace(/[!'()*]/g, (char) =>
    `%${char.charCodeAt(0).toString(16).toUpperCase()}`
  );
  if (plusIsSpace) {
    encoded = encoded.replace(/%20/g, '+');
  }
  return encoded;
}

export function parseQuery(
  input: string,
  options: ParseQueryOptions = {}
): Record<string, string | string[]> {
  const query = input.startsWith('?') ? input.slice(1) : input;
  const {
    query_separator: querySeparator = QUERY_SEPARATOR,
    pair_separator: pairSeparator = PAIR_SEPARATOR,
    plus_is_space: plusIsSpace = false,
  } = options;

  const result: Record<string, string | string[]> = {};
  if (!query) {
    return result;
  }

  const segments = querySeparator ? query.split(querySeparator) : [query];
  for (const segment of segments) {
    if (segment === '') {
      continue;
    }

    let keyPart = segment;
    let valuePart = '';
    if (pairSeparator) {
      const index = segment.indexOf(pairSeparator);
      if (index >= 0) {
        keyPart = segment.slice(0, index);
        valuePart = segment.slice(index + pairSeparator.length);
      }
    }

    const key = decodeComponent(keyPart, plusIsSpace);
    const value = decodeComponent(valuePart, plusIsSpace);

    if (Object.prototype.hasOwnProperty.call(result, key)) {
      const existing = result[key];
      if (Array.isArray(existing)) {
        existing.push(value);
      } else {
        result[key] = [existing, value];
      }
    } else {
      result[key] = value;
    }
  }

  return result;
}

export function stringifyQuery(
  obj: Record<string, string | string[]>,
  options: StringifyQueryOptions = {}
): string {
  const {
    query_separator: querySeparator = QUERY_SEPARATOR,
    pair_separator: pairSeparator = PAIR_SEPARATOR,
    plus_is_space: plusIsSpace = false,
  } = options;

  const segments: string[] = [];
  const encode = (value: string) => encodeComponent(value, plusIsSpace);

  for (const key of Object.keys(obj)) {
    const rawValue = obj[key];
    if (rawValue === null || rawValue === undefined) {
      continue;
    }

    const values = Array.isArray(rawValue) ? rawValue : [rawValue];
    const encodedKey = encode(String(key));

    for (const item of values) {
      if (item === null || item === undefined) {
        continue;
      }

      const encodedValue = encode(String(item));
      segments.push(`${encodedKey}${pairSeparator}${encodedValue}`);
    }
  }

  if (segments.length === 0) {
    return '';
  }

  return querySeparator ? segments.join(querySeparator) : segments.join('');
}
