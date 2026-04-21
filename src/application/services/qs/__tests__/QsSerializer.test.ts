import { serialize } from "../QsSerializer";

describe("QsSerializer.serialize", () => {
  it("returns empty string for empty object", () => {
    expect(serialize({})).toBe("");
  });

  it("serializes flat object", () => {
    expect(serialize({ a: "1", b: "2" })).toBe("a=1&b=2");
  });

  it("uses array_format=indices by default", () => {
    expect(serialize({ a: ["x", "y"] })).toBe("a%5B0%5D=x&a%5B1%5D=y");
  });

  it("array_format=brackets", () => {
    expect(serialize({ a: ["x", "y"] }, { array_format: "brackets" })).toBe(
      "a%5B%5D=x&a%5B%5D=y"
    );
  });

  it("array_format=repeat", () => {
    expect(serialize({ a: ["x", "y"] }, { array_format: "repeat" })).toBe("a=x&a=y");
  });

  it("array_format=comma", () => {
    expect(serialize({ a: ["x", "y"] }, { array_format: "comma" })).toBe("a=x%2Cy");
  });

  it("encodes spaces as %20 and reserved chars", () => {
    expect(serialize({ q: "hello world" })).toBe("q=hello%20world");
    expect(serialize({ q: "a&b=c" })).toBe("q=a%26b%3Dc");
  });

  it("serializes nested objects", () => {
    expect(serialize({ a: { b: "1" } })).toBe("a%5Bb%5D=1");
  });

  it("omits undefined values", () => {
    expect(serialize({ a: "1", b: undefined as any })).toBe("a=1");
  });

  it("sort_keys=true sorts alphabetically", () => {
    expect(serialize({ b: "2", a: "1" }, { sort_keys: true })).toBe("a=1&b=2");
  });

  it("add_question_mark=true prepends ?", () => {
    expect(serialize({ a: "1" }, { add_question_mark: true })).toBe("?a=1");
  });

  it("add_question_mark with empty object returns empty string", () => {
    expect(serialize({}, { add_question_mark: true })).toBe("");
  });
});
