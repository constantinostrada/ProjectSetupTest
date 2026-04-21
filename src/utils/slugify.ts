export const DEFAULT_SLUG_SEPARATOR = '-';
export const DEFAULT_SLUG_MAX_LENGTH = 100;

export interface SlugifyOptions {
  separator?: string;
  maxLength?: number;
  preserveCase?: boolean;
}

const SEPARATOR_ESCAPE_REGEX = /[.*+?^${}()|[\]\\]/g;

const escapeRegExp = (value: string): string => value.replace(SEPARATOR_ESCAPE_REGEX, '\\$&');

export const slugify = (input: string, options: SlugifyOptions = {}): string => {
  if (!input) {
    return '';
  }

  const separator = options.separator ?? DEFAULT_SLUG_SEPARATOR;
  const maxLength = options.maxLength ?? DEFAULT_SLUG_MAX_LENGTH;
  const preserveCase = options.preserveCase === true;
  const escapedSeparator = separator ? escapeRegExp(separator) : '';

  let result = input.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  if (!preserveCase) {
    result = result.toLowerCase();
  }

  const nonAlphanumericRegex = /[^a-zA-Z0-9]+/g;
  result = result.replace(nonAlphanumericRegex, separator);

  if (separator) {
    const collapseSeparatorsRegex = new RegExp(`${escapedSeparator}{2,}`, 'g');
    result = result.replace(collapseSeparatorsRegex, separator);

    const trimStartRegex = new RegExp(`^${escapedSeparator}+`);
    const trimEndRegex = new RegExp(`${escapedSeparator}+$`);
    result = result.replace(trimStartRegex, '').replace(trimEndRegex, '');
  } else {
    result = result.trim();
  }

  if (!result) {
    return '';
  }

  if (maxLength <= 0) {
    return '';
  }

  if (result.length > maxLength) {
    let truncated = result.slice(0, maxLength);

    if (separator) {
      const lastSeparatorIndex = truncated.lastIndexOf(separator);
      if (lastSeparatorIndex > 0) {
        truncated = truncated.slice(0, lastSeparatorIndex);
      }

      const trimEndRegex = new RegExp(`${escapedSeparator}+$`);
      truncated = truncated.replace(trimEndRegex, '');
    }

    if (!truncated) {
      truncated = result.slice(0, maxLength);
    }

    result = truncated;
  }

  if (separator && result) {
    const trimEndRegex = new RegExp(`${escapedSeparator}+$`);
    result = result.replace(trimEndRegex, '');
  }

  if (result.length > maxLength) {
    result = result.slice(0, maxLength);
  }

  return result;
};
