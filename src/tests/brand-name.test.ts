import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { nl } from '../i18n/locales/nl';
import { en } from '../i18n/locales/en';
import { fr } from '../i18n/locales/fr';

const strings = (value: unknown): string[] =>
  typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];

const otherBrand = /BMX (Calendar|Calendrier)\b/;

describe('brand name', () => {
  it.each([
    ['nl', nl],
    ['en', en],
    ['fr', fr],
  ])('%s calls the app "BMX Kalender" only', (_, locale) => {
    const all = strings(locale);
    expect(all.filter((s) => otherBrand.test(s))).toEqual([]);
    expect(all.some((s) => s.includes('BMX Kalender'))).toBe(true);
  });

  it('route titles, index.html and the manifest use "BMX Kalender"', () => {
    for (const file of ['src/router/routes.ts', 'index.html', 'public/manifest.json']) {
      expect(readFileSync(file, 'utf8')).not.toMatch(otherBrand);
    }
  });

  it('keeps generic calendar words translated', () => {
    expect(nl.myEvents.saveCalendar).toBe('Kalender opslaan');
    expect(en.nav.myCalendar).toBe('Create my calendar');
  });
});
