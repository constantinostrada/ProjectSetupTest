export const CODE_LENGTH = 6;
export const EXPIRY_MS = 300_000;
export const MAX_ATTEMPTS = 3;

interface OtpEntry {
  created_at: number;
  attempts: number;
}

export type ValidateReason =
  | 'not_found'
  | 'expired'
  | 'too_many_attempts'
  | 'invalid';

export interface ValidateResult {
  valid: boolean;
  reason?: ValidateReason;
}

/**
 * OtpService: generates and validates 6-digit OTP codes stored in-memory.
 *
 * Store shape: Map<code, { created_at, attempts }>
 *
 * Because the store is keyed by the code itself, we need to support the
 * "invalid attempt" semantics described in the spec. To do so we treat ALL
 * currently live (non-expired) entries as a single active session for the
 * purpose of counting failed attempts: if a caller submits a code that is
 * not present in the store but at least one live entry exists, we increment
 * that live entry's attempts counter and return `invalid`. Once any live
 * entry reaches MAX_ATTEMPTS, further validations return `too_many_attempts`
 * until it expires or is consumed.
 */
export class OtpService {
  private store: Map<string, OtpEntry> = new Map();

  generate(): string {
    let code = '';
    for (let i = 0; i < CODE_LENGTH; i++) {
      code += Math.floor(Math.random() * 10).toString();
    }
    this.store.set(code, { created_at: Date.now(), attempts: 0 });
    return code;
  }

  validate(code: string): ValidateResult {
    const now = Date.now();

    // Purge expired entries first so subsequent logic is clean.
    for (const [key, entry] of this.store.entries()) {
      if (now > entry.created_at + EXPIRY_MS) {
        this.store.delete(key);
      }
    }

    const entry = this.store.get(code);

    if (entry) {
      // Entry is guaranteed non-expired (we just purged).
      if (entry.attempts >= MAX_ATTEMPTS) {
        return { valid: false, reason: 'too_many_attempts' };
      }
      // Match: one-use, remove from store.
      this.store.delete(code);
      return { valid: true };
    }

    // No entry by this code. Two sub-cases:
    // 1. There IS at least one live entry -> this counts as an invalid attempt
    //    against the most-recently-created live entry.
    // 2. There are no live entries at all -> original code was never generated
    //    or already expired -> not_found.
    const liveEntries = Array.from(this.store.entries());
    if (liveEntries.length === 0) {
      return { valid: false, reason: 'not_found' };
    }

    // Check if any live entry has already been locked out.
    const lockedOut = liveEntries.find(([, e]) => e.attempts >= MAX_ATTEMPTS);
    if (lockedOut) {
      return { valid: false, reason: 'too_many_attempts' };
    }

    // Pick the most recently created live entry and increment its attempts.
    liveEntries.sort((a, b) => b[1].created_at - a[1].created_at);
    const [, target] = liveEntries[0];
    target.attempts += 1;

    if (target.attempts >= MAX_ATTEMPTS) {
      return { valid: false, reason: 'too_many_attempts' };
    }
    return { valid: false, reason: 'invalid' };
  }
}
