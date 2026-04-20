import {
  encode,
  decode,
  STANDARD_ALPHABET,
  URL_SAFE_ALPHABET,
  PADDING_CHAR,
} from "./Base64Util";

describe("Base64Util", () => {
  describe("constants", () => {
    it("exports expected alphabets and padding", () => {
      expect(STANDARD_ALPHABET).toBe(
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
      );
      expect(URL_SAFE_ALPHABET).toBe(
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
      );
      expect(PADDING_CHAR).toBe("=");
    });
  });

  describe("encode", () => {
    it("round-trips ASCII 'hello world'", () => {
      const encoded = encode("hello world");
      expect(encoded).toBe("aGVsbG8gd29ybGQ=");
      expect(decode(encoded)).toBe("hello world");
    });

    it("round-trips Unicode 'Café ñoño 🚀'", () => {
      const original = "Café ñoño 🚀";
      const encoded = encode(original);
      expect(decode(encoded)).toBe(original);
    });

    it("round-trips simple Unicode 'Café'", () => {
      expect(decode(encode("Café"))).toBe("Café");
    });

    it("with pad=false strips trailing '='", () => {
      const padded = encode("hello world", { pad: true });
      const unpadded = encode("hello world", { pad: false });
      expect(padded.endsWith("=")).toBe(true);
      expect(unpadded.endsWith("=")).toBe(false);
      expect(unpadded).toBe("aGVsbG8gd29ybGQ");
    });

    it("with url_safe replaces '+/' with '-_'", () => {
      const input = "\u00fb\u00ff\u00bf";
      const std = encode(input, { url_safe: false, pad: false });
      const safe = encode(input, { url_safe: true, pad: false });
      expect(std).toMatch(/[+/]/);
      expect(safe).not.toMatch(/[+/]/);
      expect(safe).toBe(std.replace(/\+/g, "-").replace(/\//g, "_"));
    });

    it("encode('') === ''", () => {
      expect(encode("")).toBe("");
    });

    it("encodes arbitrary bytes and roundtrips", () => {
      const input = "\x00\xff\x7f";
      const encoded = encode(input);
      expect(encoded).toMatch(/^[A-Za-z0-9+/]+=*$/);
      expect(decode(encoded)).toBe(input);
    });
  });

  describe("decode", () => {
    it("decodes standard with padding", () => {
      expect(decode("aGVsbG8gd29ybGQ=")).toBe("hello world");
    });

    it("decodes standard without padding", () => {
      expect(decode("aGVsbG8gd29ybGQ")).toBe("hello world");
    });

    it("decodes URL-safe string without padding", () => {
      const input = "\u00fb\u00ff\u00bf";
      const encoded = encode(input, { url_safe: true, pad: false });
      expect(decode(encoded, { url_safe: true })).toBe(input);
    });

    it("decode('') === ''", () => {
      expect(decode("")).toBe("");
    });

    it("throws TypeError on invalid characters", () => {
      expect(() => decode("aGVsbG8g!!!!")).toThrow(TypeError);
    });

    it("throws TypeError on mixed '+' and url_safe mode", () => {
      const stdEncoded = encode("\u00fb\u00ff\u00bf", {
        url_safe: false,
        pad: false,
      });
      expect(stdEncoded).toMatch(/[+/]/);
      expect(() => decode(stdEncoded, { url_safe: true })).toThrow(TypeError);
    });

    it("throws TypeError on mixed '-_' and standard mode", () => {
      const safeEncoded = encode("\u00fb\u00ff\u00bf", {
        url_safe: true,
        pad: false,
      });
      expect(safeEncoded).toMatch(/[-_]/);
      expect(() => decode(safeEncoded, { url_safe: false })).toThrow(
        TypeError
      );
    });

    it("throws TypeError on invalid length (mod 4 === 1)", () => {
      expect(() => decode("aGVsb")).toThrow(TypeError);
    });

    it("throws TypeError on padding in middle of string", () => {
      expect(() => decode("aGVs=G8g")).toThrow(TypeError);
    });
  });
});
