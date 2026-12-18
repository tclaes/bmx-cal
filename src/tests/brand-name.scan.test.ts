import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { nl } from '../i18n/locales/nl';
import { en } from '../i18n/locales/en';
import { fr } from '../i18n/locales/fr';

const strings = (value: unknown): string[] =>
  typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];

// \s+ also catches a name wrapped over two lines in markup
const otherBrand = /BMX\s+(Calendar|Calendrier)\b/;

const sourceFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'tests' ? [] : sourceFiles(path);
    // JSON too: src/config/release.json holds the release notes published on GitHub.
    return /\.(ts|svelte|json)$/.test(entry.name) ? [path] : [];
  });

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

  it.each(['src/config/page-meta.ts', 'src/app.html', 'static/manifest.json', 'supabase/functions/_shared/ical.ts'])(
    '%s names the app "BMX Kalender"',
    (file) => {
      const text = readFileSync(file, 'utf8');
      expect(text).toContain('BMX Kalender');
      expect(text).not.toMatch(otherBrand);
    },
  );

  it('no app source (including JSON such as release notes) names the app "BMX Calendar" or "BMX Calendrier"', () => {
    const offenders = sourceFiles('src').filter((file) => otherBrand.test(readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('keeps generic calendar words translated', () => {
    expect(nl.myEvents.saveCalendar).toBe('Kalender opslaan');
    expect(en.nav.myCalendar).toBe('Create my calendar');
  });
});
