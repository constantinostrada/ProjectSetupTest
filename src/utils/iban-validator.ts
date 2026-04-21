export const MIN_IBAN_LENGTH = 15;
export const MAX_IBAN_LENGTH = 34;

export const COUNTRY_LENGTHS: Record<string, number> = {
  AR: 22,
  ES: 24,
  DE: 22,
  FR: 27,
  GB: 22,
  IT: 27,
  US: 0,
};

export interface IbanValidationResult {
  valid: boolean;
  reason?:
    | "too_short"
    | "too_long"
    | "invalid_country"
    | "wrong_length_for_country"
    | "invalid_chars"
    | "checksum_fail";
  country?: string;
  formatted?: string;
}

function normalize(input: string): string {
  return (input || "").replace(/\s+/g, "").toUpperCase();
}

function formatInBlocks(iban: string): string {
  return iban.match(/.{1,4}/g)?.join(" ") ?? iban;
}

function mod97(numericString: string): number {
  // Process in chunks to avoid BigInt / overflow
  let remainder = 0;
  for (let i = 0; i < numericString.length; i++) {
    const digit = numericString.charCodeAt(i) - 48;
    remainder = (remainder * 10 + digit) % 97;
  }
  return remainder;
}

function lettersToDigits(s: string): string {
  let out = "";
  for (const ch of s) {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) {
      // A=10 ... Z=35
      out += (code - 55).toString();
    } else {
      out += ch;
    }
  }
  return out;
}

export function validateIban(input: string): IbanValidationResult {
  const normalized = normalize(input);

  if (normalized.length < MIN_IBAN_LENGTH) {
    return { valid: false, reason: "too_short" };
  }
  if (normalized.length > MAX_IBAN_LENGTH) {
    return { valid: false, reason: "too_long" };
  }

  const country = normalized.slice(0, 2);

  if (!/^[A-Z]{2}$/.test(country) || !(country in COUNTRY_LENGTHS)) {
    return { valid: false, reason: "invalid_country", country };
  }

  const expectedLength = COUNTRY_LENGTHS[country];
  if (expectedLength === 0) {
    return { valid: false, reason: "invalid_country", country };
  }

  if (normalized.length !== expectedLength) {
    return { valid: false, reason: "wrong_length_for_country", country };
  }

  if (!/^[A-Z0-9]+$/.test(normalized)) {
    return { valid: false, reason: "invalid_chars", country };
  }

  // MOD-97 checksum: move first 4 chars to the end, convert letters to digits
  const rearranged = normalized.slice(4) + normalized.slice(0, 4);
  const numeric = lettersToDigits(rearranged);

  if (mod97(numeric) !== 1) {
    return { valid: false, reason: "checksum_fail", country };
  }

  return {
    valid: true,
    country,
    formatted: formatInBlocks(normalized),
  };
}
