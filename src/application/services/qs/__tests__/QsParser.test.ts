import { parse } from "../QsParser";

describe("QsParser.parse", () => {
  it("parses flat key=value pairs", () => {
    expect(parse("a=1&b=2")).toEqual({ a: "1", b: "2" });
  });

  it("strips leading ?", () => {
    expect(parse("?a=1&b=2")).toEqual({ a: "1", b: "2" });
  });

  it("returns empty object for empty string", () => {
    expect(parse("")).toEqual({});
    expect(parse("?")).toEqual({});
  });

  it("groups duplicates into array", () => {
    expect(parse("a=1&a=2")).toEqual({ a: ["1", "2"] });
  });

  it("treats missing = as empty value", () => {
    expect(parse("a&b")).toEqual({ a: "", b: "" });
  });

  it("decodes + as space and %XX sequences", () => {
    expect(parse("q=hello+world")).toEqual({ q: "hello world" });
    expect(parse("q=a%20b%26c")).toEqual({ q: "a b&c" });
  });

  it("parses bracket nesting into nested object", () => {
    expect(parse("a[b]=1&a[c]=2")).toEqual({ a: { b: "1", c: "2" } });
  });

  it("parses numeric indices into arrays", () => {
    expect(parse("a[0]=x&a[1]=y")).toEqual({ a: ["x", "y"] });
  });

  it("throws TypeError when depth exceeds MAX_DEPTH", () => {
    // MAX_DEPTH = 5 → a[b][c][d][e][f] has path length 6
    expect(() => parse("a[b][c][d][e][f]=1")).toThrow(TypeError);
  });

  it("handles deeply nested within limit", () => {
    expect(parse("a[b][c]=1")).toEqual({ a: { b: { c: "1" } } });
  });
});
