/**
 * Base64 encoder/decoder with URL-safe variants.
 * Pure implementation (no Buffer.from(x, 'base64') shortcuts).
 */

export const STANDARD_ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
export const URL_SAFE_ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
export const PADDING_CHAR = "=";

function buildDecodeMap(alphabet: string): Record<string, number> {
  const map: Record<string, number> = {};
  for (let i = 0; i < alphabet.length; i++) {
    map[alphabet[i]] = i;
  }
  return map;
}

const STANDARD_DECODE_MAP = buildDecodeMap(STANDARD_ALPHABET);
const URL_SAFE_DECODE_MAP = buildDecodeMap(URL_SAFE_ALPHABET);

export interface EncodeOptions {
  url_safe?: boolean;
  pad?: boolean;
}

export interface DecodeOptions {
  url_safe?: boolean;
}

export function encode(input: string, opts?: EncodeOptions): string {
  const url_safe = opts?.url_safe ?? false;
  const pad = opts?.pad ?? true;

  if (input === "") return "";

  const alphabet = url_safe ? URL_SAFE_ALPHABET : STANDARD_ALPHABET;
  const bytes = Buffer.from(input, "utf-8");

  let output = "";
  const len = bytes.length;
  let i = 0;

  // Process 3-byte groups
  for (; i + 3 <= len; i += 3) {
    const b1 = bytes[i];
    const b2 = bytes[i + 1];
    const b3 = bytes[i + 2];

    output += alphabet[(b1 >> 2) & 0x3f];
    output += alphabet[((b1 << 4) | (b2 >> 4)) & 0x3f];
    output += alphabet[((b2 << 2) | (b3 >> 6)) & 0x3f];
    output += alphabet[b3 & 0x3f];
  }

  const remaining = len - i;
  if (remaining === 1) {
    const b1 = bytes[i];
    output += alphabet[(b1 >> 2) & 0x3f];
    output += alphabet[(b1 << 4) & 0x3f];
    if (pad) output += PADDING_CHAR + PADDING_CHAR;
  } else if (remaining === 2) {
    const b1 = bytes[i];
    const b2 = bytes[i + 1];
    output += alphabet[(b1 >> 2) & 0x3f];
    output += alphabet[((b1 << 4) | (b2 >> 4)) & 0x3f];
    output += alphabet[(b2 << 2) & 0x3f];
    if (pad) output += PADDING_CHAR;
  }

  return output;
}

export function decode(input: string, opts?: DecodeOptions): string {
  const url_safe = opts?.url_safe ?? false;

  if (input === "") return "";

  const decodeMap = url_safe ? URL_SAFE_DECODE_MAP : STANDARD_DECODE_MAP;

  // Detect mixed alphabets
  if (url_safe) {
    if (input.includes("+") || input.includes("/")) {
      throw new TypeError(
        "Mixed alphabet: URL-safe mode does not allow '+' or '/'"
      );
    }
  } else {
    if (input.includes("-") || input.includes("_")) {
      throw new TypeError(
        "Mixed alphabet: standard mode does not allow '-' or '_'"
      );
    }
  }

  // Strip trailing padding
  let stripped = input;
  while (stripped.endsWith(PADDING_CHAR)) {
    stripped = stripped.slice(0, -1);
  }

  // Ensure no padding in middle
  if (stripped.includes(PADDING_CHAR)) {
    throw new TypeError("Invalid padding location");
  }

  const len = stripped.length;

  // Validate length: mod 4 cannot be 1
  if (len % 4 === 1) {
    throw new TypeError("Invalid base64 length");
  }

  // Validate all chars
  for (let k = 0; k < len; k++) {
    if (!(stripped[k] in decodeMap)) {
      throw new TypeError(`Invalid base64 character: '${stripped[k]}'`);
    }
  }

  const bytes: number[] = [];
  let i = 0;

  // Full 4-char groups
  for (; i + 4 <= len; i += 4) {
    const c1 = decodeMap[stripped[i]];
    const c2 = decodeMap[stripped[i + 1]];
    const c3 = decodeMap[stripped[i + 2]];
    const c4 = decodeMap[stripped[i + 3]];

    bytes.push(((c1 << 2) | (c2 >> 4)) & 0xff);
    bytes.push(((c2 << 4) | (c3 >> 2)) & 0xff);
    bytes.push(((c3 << 6) | c4) & 0xff);
  }

  const remaining = len - i;
  if (remaining === 2) {
    const c1 = decodeMap[stripped[i]];
    const c2 = decodeMap[stripped[i + 1]];
    bytes.push(((c1 << 2) | (c2 >> 4)) & 0xff);
  } else if (remaining === 3) {
    const c1 = decodeMap[stripped[i]];
    const c2 = decodeMap[stripped[i + 1]];
    const c3 = decodeMap[stripped[i + 2]];
    bytes.push(((c1 << 2) | (c2 >> 4)) & 0xff);
    bytes.push(((c2 << 4) | (c3 >> 2)) & 0xff);
  }

  return Buffer.from(bytes).toString("utf-8");
}
