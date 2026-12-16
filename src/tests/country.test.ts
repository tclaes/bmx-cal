import { describe, it, expect } from 'vitest';
import { resolveCountryCode, countryNames } from '@shared/utils';

describe('resolveCountryCode', () => {
  it('accepts ISO codes in any case', () => {
    expect(resolveCountryCode('BE')).toBe('BE');
    expect(resolveCountryCode(' lv ')).toBe('LV');
  });

  it('accepts names in English, Dutch and French', () => {
    expect(resolveCountryCode('Latvia')).toBe('LV');
    expect(resolveCountryCode('Letland')).toBe('LV');
    expect(resolveCountryCode('Lettonie')).toBe('LV');
    expect(resolveCountryCode('België')).toBe('BE');
    expect(resolveCountryCode('belgique')).toBe('BE');
  });

  it('returns null for values that are no country', () => {
    expect(resolveCountryCode('Somewhere')).toBeNull();
    expect(resolveCountryCode('ZZ')).toBeNull();
    expect(resolveCountryCode('EU')).toBeNull();
    expect(resolveCountryCode('')).toBeNull();
    expect(resolveCountryCode(null)).toBeNull();
  });
});

describe('countryNames', () => {
  it('gives the names in en, nl and fr without duplicates', () => {
    expect(countryNames('LV')).toEqual(['Latvia', 'Letland', 'Lettonie']);
    expect(countryNames('be')).toEqual(['Belgium', 'België', 'Belgique']);
  });

  it('returns [] for an unknown code', () => {
    expect(countryNames('ZZ')).toEqual([]);
  });
});
