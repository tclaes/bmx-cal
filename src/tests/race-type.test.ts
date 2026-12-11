import { describe, it, expect } from 'vitest';
import { getRaceTypeKey, getRaceTypeCode, getTypeStyle, readableText, relativeLuminance } from '../shared/utils/race-type';

describe('race-type', () => {
  it.each([
    ['Cycling Vlaanderen', 'cv'],
    ['Belgian Cycling', 'tc'],
    ['Wallonie Cycling', 'cw'],
    ['3 Nations Cup', '3nc'],
    ['European Cup', 'ec'],
    ['World Cup', 'wc'],
    ['EC', 'ec'],
    ['3nc', '3nc'],
  ])('maps %s to %s', (input, key) => {
    expect(getRaceTypeKey(input)).toBe(key);
  });

  it('falls back to unknown for types without tokens', () => {
    expect(getRaceTypeKey('Dare2Race')).toBe('unknown');
    expect(getRaceTypeKey('')).toBe('unknown');
    expect(getRaceTypeKey(null)).toBe('unknown');
  });

  it('returns the code for known types and 3 letters for unknown ones', () => {
    expect(getRaceTypeCode('European Cup')).toBe('EC');
    expect(getRaceTypeCode('Training')).toBe('TRA');
  });
});

describe('getTypeStyle', () => {
  const base = { name: 'Dare2Race', short_code: 'D2R', color_code: '#ce4589', custom_color: true };

  it('keeps tokens for a built-in type that was not customised', () => {
    const s = getTypeStyle({ name: 'European Cup', short_code: 'EC', color_code: '#ef4444', custom_color: false });
    expect(s).toMatchObject({ key: 'ec', code: 'EC', color: null });
  });

  it('draws a customised built-in type from its stored color', () => {
    const s = getTypeStyle({ name: 'European Cup', short_code: 'EC', color_code: '#ef4444', custom_color: true });
    expect(s).toMatchObject({ key: 'custom', code: 'EC', color: '#ef4444' });
  });

  it('draws a new type from its stored color and code, not as unknown', () => {
    expect(getTypeStyle(base)).toMatchObject({ key: 'custom', code: 'D2R', color: '#ce4589' });
  });

  it('falls back to unknown without a usable color', () => {
    expect(getTypeStyle({ name: 'X', custom_color: true, color_code: 'nope' }).key).toBe('unknown');
    expect(getTypeStyle(null).key).toBe('unknown');
  });

  it('gives at least 4.5:1 text contrast on every gray level', () => {
    const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    for (let v = 0; v <= 255; v++) {
      const hex = '#' + v.toString(16).padStart(2, '0').repeat(3);
      const lum = relativeLuminance(hex)!;
      const text = readableText(hex) === 'dark' ? 0 : 1;
      expect(contrast(lum, text)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
