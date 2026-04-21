import { describe, it, expect } from 'vitest';
import { parseCsv } from './parseCsv';

describe('parseCsv', () => {
  it('parses plain rows', () => {
    expect(parseCsv('a,b,c\n1,2,3')).toEqual([
      ['a', 'b', 'c'],
      ['1', '2', '3'],
    ]);
  });

  it('parses a single row without newline', () => {
    expect(parseCsv('x,y,z')).toEqual([['x', 'y', 'z']]);
  });

  it('returns [] for empty input', () => {
    expect(parseCsv('')).toEqual([]);
  });

  it('handles quoted fields containing the delimiter', () => {
    expect(parseCsv('a,"b,c",d')).toEqual([['a', 'b,c', 'd']]);
  });

  it('handles quoted fields containing newlines', () => {
    expect(parseCsv('a,"line1\nline2",c')).toEqual([['a', 'line1\nline2', 'c']]);
  });

  it('handles CRLF line endings', () => {
    expect(parseCsv('a,b\r\nc,d')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
  });

  it('unescapes doubled quotes inside quoted fields', () => {
    expect(parseCsv('"he said ""hi""",ok')).toEqual([['he said "hi"', 'ok']]);
  });

  it('trims leading/trailing spaces on unquoted fields', () => {
    expect(parseCsv('  a  ,  b  ')).toEqual([['a', 'b']]);
  });

  it('preserves spaces inside quoted fields', () => {
    expect(parseCsv('"  a  ","  b  "')).toEqual([['  a  ', '  b  ']]);
  });

  it('handles mix of quoted and unquoted fields', () => {
    expect(parseCsv('a,"b",c,"d,e",f')).toEqual([['a', 'b', 'c', 'd,e', 'f']]);
  });

  it('ignores a single trailing newline', () => {
    expect(parseCsv('a,b\nc,d\n')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
  });

  it('preserves empty trailing field', () => {
    expect(parseCsv('a,b,')).toEqual([['a', 'b', '']]);
  });

  it('preserves empty fields between delimiters', () => {
    expect(parseCsv('a,,b')).toEqual([['a', '', 'b']]);
  });

  it('throws on unterminated quoted field', () => {
    expect(() => parseCsv('a,"unterminated,b')).toThrow(/unterminated quoted field/);
  });

  it('throws on quoted field with escaped quote but no close', () => {
    expect(() => parseCsv('"a""b')).toThrow(/unterminated quoted field/);
  });

  it('supports custom delimiter', () => {
    expect(parseCsv('a;b;c', { delimiter: ';' })).toEqual([['a', 'b', 'c']]);
  });

  it('supports custom quote character', () => {
    expect(parseCsv("a,'b,c',d", { quote: "'" })).toEqual([['a', 'b,c', 'd']]);
  });

  it('rejects multi-char delimiter', () => {
    expect(() => parseCsv('a,b', { delimiter: ',,' })).toThrow();
  });

  it('rejects delimiter equal to quote', () => {
    expect(() => parseCsv('a,b', { delimiter: '"', quote: '"' })).toThrow();
  });

  it('handles empty quoted field', () => {
    expect(parseCsv('a,"",b')).toEqual([['a', '', 'b']]);
  });

  it('handles leading whitespace before quoted field', () => {
    expect(parseCsv('a,   "hello",b')).toEqual([['a', 'hello', 'b']]);
  });
});
