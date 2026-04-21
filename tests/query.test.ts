import { describe, expect, it } from 'vitest';
import {
  parseQuery,
  stringifyQuery,
  QUERY_SEPARATOR,
  PAIR_SEPARATOR,
} from '../src/query';

describe('QUERY_SEPARATOR and PAIR_SEPARATOR', () => {
  it('expose default separator values', () => {
    expect(QUERY_SEPARATOR).toBe('&');
    expect(PAIR_SEPARATOR).toBe('=');
  });
});

describe('parseQuery', () => {
  it('parses a plain query string', () => {
    expect(parseQuery('foo=bar&baz=qux')).toEqual({ foo: 'bar', baz: 'qux' });
  });

  it('handles repeated keys as arrays', () => {
    expect(parseQuery('item=1&item=2&item=3')).toEqual({ item: ['1', '2', '3'] });
  });

  it('returns an empty object for empty input', () => {
    expect(parseQuery('')).toEqual({});
  });

  it('ignores a leading question mark', () => {
    expect(parseQuery('?foo=bar')).toEqual({ foo: 'bar' });
  });

  it('decodes percent-encoded values and round-trips', () => {
    const input = 'symbol=%E2%9C%93';
    const parsed = parseQuery(input);
    expect(parsed).toEqual({ symbol: '✓' });
    expect(stringifyQuery(parsed)).toBe(input);
  });

  it('treats malformed percent-encoding literally', () => {
    expect(parseQuery('bad=%ZZvalue')).toEqual({ bad: '%ZZvalue' });
  });

  it('supports keys without values and empty values', () => {
    expect(parseQuery('flag&empty=')).toEqual({ flag: '', empty: '' });
  });

  it('optionally treats plus as space', () => {
    expect(parseQuery('name=Foo+Bar', { plus_is_space: true })).toEqual({ name: 'Foo Bar' });
  });

  it('supports custom separators', () => {
    expect(parseQuery('a=1;b=2', { query_separator: ';' })).toEqual({ a: '1', b: '2' });
    expect(parseQuery('key:value', { pair_separator: ':' })).toEqual({ key: 'value' });
  });
});

describe('stringifyQuery', () => {
  it('stringifies simple objects', () => {
    expect(stringifyQuery({ foo: 'bar', baz: 'qux' })).toBe('foo=bar&baz=qux');
  });

  it('handles array values as repeated keys', () => {
    expect(stringifyQuery({ list: ['one', 'two'] })).toBe('list=one&list=two');
  });

  it('omits null and undefined values', () => {
    expect(stringifyQuery({ keep: 'yes', skip: null, alsoSkip: undefined, arr: ['a', null, 'b'] })).toBe('keep=yes&arr=a&arr=b');
  });

  it('percent-encodes reserved characters', () => {
    expect(stringifyQuery({ 'a b': 'c&d' })).toBe('a%20b=c%26d');
  });

  it('supports plus encoding for spaces', () => {
    expect(stringifyQuery({ name: 'Foo Bar' }, { plus_is_space: true })).toBe('name=Foo+Bar');
  });

  it('supports custom separators', () => {
    expect(stringifyQuery({ a: '1', b: '2' }, { query_separator: ';', pair_separator: ':' })).toBe('a:1;b:2');
  });
});

describe('round-trip behaviour', () => {
  it('preserves the set of key/value pairs for valid input', () => {
    const original = 'letters=a&letters=b&empty=&encoded=%E2%9C%93';
    const roundTripped = stringifyQuery(parseQuery(original));
    expect(roundTripped.split('&').sort()).toEqual(original.split('&').sort());
  });
});
