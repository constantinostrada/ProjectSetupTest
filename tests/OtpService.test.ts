import {
  OtpService,
  CODE_LENGTH,
  EXPIRY_MS,
  MAX_ATTEMPTS,
} from '../src/application/services/OtpService';

describe('OtpService', () => {
  let service: OtpService;

  beforeEach(() => {
    service = new OtpService();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('exported constants have expected values', () => {
    expect(CODE_LENGTH).toBe(6);
    expect(EXPIRY_MS).toBe(300_000);
    expect(MAX_ATTEMPTS).toBe(3);
  });

  test('generate() returns a string of 6 digits [0-9]', () => {
    const code = service.generate();
    expect(code).toHaveLength(CODE_LENGTH);
    expect(code).toMatch(/^[0-9]{6}$/);
  });

  test('generate() multiple times produces distinct codes', () => {
    const codes = new Set<string>();
    for (let i = 0; i < 50; i++) {
      codes.add(service.generate());
    }
    expect(codes.size).toBeGreaterThan(1);
  });

  test('validate with non-existent code (no live entries) returns not_found', () => {
    const result = service.validate('000000');
    expect(result).toEqual({ valid: false, reason: 'not_found' });
  });

  test('validate happy path: generate + validate same code returns valid, second validate returns not_found (one-use)', () => {
    const code = service.generate();
    expect(service.validate(code)).toEqual({ valid: true });
    expect(service.validate(code)).toEqual({
      valid: false,
      reason: 'not_found',
    });
  });

  test('validate with expired code returns expired', () => {
    const now = 1_000_000;
    const spy = jest.spyOn(Date, 'now').mockReturnValue(now);
    const code = service.generate();
    spy.mockReturnValue(now + EXPIRY_MS + 1);
    const result = service.validate(code);
    expect(result).toEqual({ valid: false, reason: 'expired' });
  });

  test('validate with invalid code 3 times: 3rd attempt returns too_many_attempts', () => {
    service.generate(); // create a live entry against which attempts are counted
    const r1 = service.validate('111111');
    const r2 = service.validate('222222');
    const r3 = service.validate('333333');
    expect(r1).toEqual({ valid: false, reason: 'invalid' });
    expect(r2).toEqual({ valid: false, reason: 'invalid' });
    expect(r3).toEqual({ valid: false, reason: 'too_many_attempts' });
  });

  test('validate with 2 invalid attempts then correct code on 3rd returns valid', () => {
    const code = service.generate();
    expect(service.validate('999999')).toEqual({
      valid: false,
      reason: 'invalid',
    });
    expect(service.validate('888888')).toEqual({
      valid: false,
      reason: 'invalid',
    });
    expect(service.validate(code)).toEqual({ valid: true });
  });
});
