import { slugify } from '../slugify';

describe('slugify', () => {
  it('converts strings with accents to ascii characters', () => {
    expect(slugify('Café au lait')).toBe('cafe-au-lait');
    expect(slugify('São Paulo')).toBe('sao-paulo');
  });

  it('replaces punctuation with separators', () => {
    expect(slugify('Hello, World!')).toBe('hello-world');
  });

  it('collapses consecutive separators', () => {
    expect(slugify('Hello   ---  World')).toBe('hello-world');
  });

  it('trims leading and trailing separators', () => {
    expect(slugify('---Hello---')).toBe('hello');
  });

  it('preserves case when requested', () => {
    expect(slugify('Hello World', { preserveCase: true })).toBe('Hello-World');
  });

  it('allows custom separator', () => {
    expect(slugify('Hello World', { separator: '_' })).toBe('hello_world');
  });

  it('respects maximum length without cutting mid word when possible', () => {
    expect(slugify('This is a very long string for slug generation', { maxLength: 15 })).toBe('this-is-a-very');
  });

  it('returns an empty string for empty input', () => {
    expect(slugify('')).toBe('');
  });

  it('falls back to a hard cut when max length leaves no full words', () => {
    expect(slugify('abc', { maxLength: 2 })).toBe('ab');
  });
});
