export interface ParseOptions {
  delimiter?: string;
  quote?: string;
}

export const DEFAULT_DELIMITER = ',';
export const DEFAULT_QUOTE = '"';

/**
 * Parse a CSV string into an array of rows.
 * Supports RFC 4180 style quoting:
 *   - Quoted fields may contain the delimiter, newlines, and escaped quotes ("").
 *   - Unquoted fields have leading/trailing spaces trimmed; quoted fields preserve them.
 *   - A single trailing newline does not produce an extra empty row.
 *
 * @throws Error when input contains an unterminated quoted field.
 */
export function parseCsv(input: string, options: ParseOptions = {}): string[][] {
  const delimiter = options.delimiter ?? DEFAULT_DELIMITER;
  const quote = options.quote ?? DEFAULT_QUOTE;

  if (delimiter.length !== 1) {
    throw new Error('parseCsv: delimiter must be a single character');
  }
  if (quote.length !== 1) {
    throw new Error('parseCsv: quote must be a single character');
  }
  if (delimiter === quote) {
    throw new Error('parseCsv: delimiter and quote must differ');
  }

  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let fieldWasQuoted = false;
  let fieldStarted = false; // any char (even whitespace) seen in current field

  const finishField = () => {
    if (fieldWasQuoted) {
      row.push(field);
    } else {
      row.push(field.trim());
    }
    field = '';
    fieldWasQuoted = false;
    fieldStarted = false;
  };

  const finishRow = () => {
    finishField();
    rows.push(row);
    row = [];
  };

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];

    if (inQuotes) {
      if (ch === quote) {
        // Check for escaped quote
        if (i + 1 < input.length && input[i + 1] === quote) {
          field += quote;
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    // Not in quotes
    if (ch === quote) {
      // A quote opens a quoted field only if field hasn't started with real content.
      // Leading whitespace before a quote is allowed and discarded (since unquoted
      // fields trim anyway). If non-whitespace chars precede it, treat as literal.
      if (!fieldStarted || field.trim() === '') {
        field = '';
        fieldStarted = true;
        fieldWasQuoted = true;
        inQuotes = true;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === delimiter) {
      finishField();
      continue;
    }

    if (ch === '\r') {
      // Handle CRLF and lone CR as a row terminator
      if (i + 1 < input.length && input[i + 1] === '\n') {
        i++;
      }
      finishRow();
      continue;
    }

    if (ch === '\n') {
      finishRow();
      continue;
    }

    // Post-quote trailing whitespace between closing quote and delimiter is ignored
    if (fieldWasQuoted && !inQuotes) {
      if (ch === ' ' || ch === '\t') {
        continue;
      }
      // Non-whitespace after closing quote (and not a delimiter/newline) — treat as literal append
      field += ch;
      fieldStarted = true;
      continue;
    }

    field += ch;
    fieldStarted = true;
  }

  if (inQuotes) {
    throw new Error('parseCsv: unterminated quoted field');
  }

  // Flush last field/row unless the input ended exactly on a newline (no trailing content)
  const lastChar = input.length > 0 ? input[input.length - 1] : '';
  const endedOnNewline = lastChar === '\n' || lastChar === '\r';

  if (input.length === 0) {
    return [];
  }

  if (!endedOnNewline || field.length > 0 || row.length > 0 || fieldWasQuoted) {
    finishRow();
  }

  return rows;
}
