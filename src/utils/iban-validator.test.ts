import { describe, it, expect } from "@jest/globals";
import { validateIban } from "./iban-validator";

describe("validateIban", () => {
  it("validates a real Spanish IBAN", () => {
    const result = validateIban("ES9121000418450200051332");
    expect(result.valid).toBe(true);
    expect(result.country).toBe("ES");
    expect(result.formatted).toBe("ES91 2100 0418 4502 0005 1332");
  });

  it("normalizes spaces in the input", () => {
    const result = validateIban("ES91 2100 0418 4502 0005 1332");
    expect(result.valid).toBe(true);
    expect(result.formatted).toBe("ES91 2100 0418 4502 0005 1332");
  });

  it("validates a real UK IBAN", () => {
    const result = validateIban("GB82WEST12345698765432");
    expect(result.valid).toBe(true);
    expect(result.country).toBe("GB");
    expect(result.formatted).toBe("GB82 WEST 1234 5698 7654 32");
  });

  it("normalizes lowercase input to uppercase", () => {
    const result = validateIban("gb82west12345698765432");
    expect(result.valid).toBe(true);
    expect(result.country).toBe("GB");
  });

  it("rejects unknown country code", () => {
    const result = validateIban("XX9121000418450200051332");
    expect(result.valid).toBe(false);
    expect(result.reason).toBe("invalid_country");
  });

  it("rejects US because IBAN is not supported (length=0)", () => {
    const result = validateIban("US1234567890123456");
    expect(result.valid).toBe(false);
    expect(result.reason).toBe("invalid_country");
  });

  it("rejects ES IBAN with wrong length", () => {
    const result = validateIban("ES912100041845020005133");
    expect(result.valid).toBe(false);
    expect(result.reason).toBe("wrong_length_for_country");
  });

  it("rejects too short input", () => {
    const result = validateIban("ES");
    expect(result.valid).toBe(false);
    expect(result.reason).toBe("too_short");
  });

  it("rejects too long input", () => {
    const result = validateIban("ES91" + "0".repeat(40));
    expect(result.valid).toBe(false);
    expect(result.reason).toBe("too_long");
  });

  it("rejects IBAN with bad checksum", () => {
    const result = validateIban("ES91 2100 0418 4502 0005 1333");
    expect(result.valid).toBe(false);
    expect(result.reason).toBe("checksum_fail");
  });

  it("rejects IBAN with invalid characters", () => {
    const result = validateIban("ES9121000418450200051!32");
    expect(result.valid).toBe(false);
    expect(result.reason).toBe("invalid_chars");
  });

  it("formats valid IBAN in blocks of 4", () => {
    const result = validateIban("ES9121000418450200051332");
    expect(result.formatted).toBe("ES91 2100 0418 4502 0005 1332");
  });
});
