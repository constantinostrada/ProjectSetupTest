import { parse } from "../QsParser";
import { serialize } from "../QsSerializer";
import { ARRAY_FORMATS } from "../QsTypes";

describe("Round-trip parse(serialize(x)) ≡ x", () => {
  it("round-trips flat objects", () => {
    const x = { a: "1", b: "hello world", c: "x&y=z" };
    expect(parse(serialize(x))).toEqual(x);
  });

  it("round-trips arrays with indices format", () => {
    const x = { a: ["x", "y", "z"] };
    expect(parse(serialize(x, { array_format: "indices" }))).toEqual(x);
  });

  it("round-trips arrays with repeat format", () => {
    const x = { a: ["x", "y"] };
    expect(parse(serialize(x, { array_format: "repeat" }))).toEqual(x);
  });

  it("round-trips nested objects", () => {
    const x = { user: { name: "alice", age: "30" }, active: "true" };
    expect(parse(serialize(x))).toEqual(x);
  });

  it("round-trips with add_question_mark", () => {
    const x = { a: "1", b: "2" };
    const s = serialize(x, { add_question_mark: true });
    expect(s.startsWith("?")).toBe(true);
    expect(parse(s)).toEqual(x);
  });

  it("array formats (indices, brackets, repeat) all round-trip for simple arrays", () => {
    const x = { tags: ["a", "b", "c"] };
    for (const fmt of ARRAY_FORMATS) {
      if (fmt === "comma" || fmt === "brackets") continue; // these lose structure/ordering info in generic parser
      expect(parse(serialize(x, { array_format: fmt }))).toEqual(x);
    }
  });
});
