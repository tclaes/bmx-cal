import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { en } from '../i18n/locales/en';
import { nl } from '../i18n/locales/nl';
import { fr } from '../i18n/locales/fr';
import { CONTENT_PAGES, languageVersions } from '../routes/sitemap';
import { DEFAULT_LOCALE, LOCALE_STORAGE_KEY, LOCALIZED_PATH, PREFIXED_LOCALES, SUPPORTED_LOCALES } from '../i18n';

// Prerendered pages are what crawlers read: each has translated meta, and src/app.html's inline
// language check follows the app's own rule.

const routesDir = 'src/routes';
// Pages with an address per language (src/i18n/paths.ts).
const LANG_DIR = '/[[lang=lang]]';

/** Folders of prerendered pages, relative to src/routes. */
function prerenderedDirs(dir = routesDir): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return prerenderedDirs(path);
    if (entry.name !== '+page.ts' && entry.name !== '+page.server.ts') return [];
    if (!/export const prerender = true/.test(readFileSync(path, 'utf8'))) return [];
    const route = dir.slice(routesDir.length);
    // The not-found page has no address of its own; NotFoundPage sets its title and noindex.
    return route === '/404' ? [] : [route];
  });
}

const pathOf = (dir: string) => dir.replace(LANG_DIR, '') || '/';

describe('page meta', () => {
  it.each([
    ['nl', nl],
    ['fr', fr],
  ])('has the same pages in %s as in English, each with a title and description', (_, translations) => {
    expect(Object.keys(translations.meta).sort()).toEqual(Object.keys(en.meta).sort());
    for (const [path, { title, description }] of Object.entries(translations.meta)) {
      expect(title, path).toMatch(/ - BMX Kalender$|^BMX Kalender - /);
      expect(description.length, path).toBeGreaterThan(40);
    }
  });

  it('is rendered by every prerendered page', () => {
    const dirs = prerenderedDirs();
    expect(dirs.length).toBeGreaterThan(0);
    for (const dir of dirs) {
      const path = pathOf(dir);
      expect(Object.keys(nl.meta), path).toContain(path);
      const page = join(routesDir, dir, '+page.svelte');
      expect(readFileSync(page, 'utf8'), page).toContain(`<PageMeta path="${path}" />`);
    }
  });

  it('has an address per language exactly for the pages in the [[lang=lang]] folder', () => {
    for (const dir of prerenderedDirs()) {
      expect(LOCALIZED_PATH.test(pathOf(dir)), dir).toBe(dir.startsWith(LANG_DIR));
    }
  });

  it('lists every prerendered page in the sitemap', () => {
    expect([...CONTENT_PAGES].sort()).toEqual(prerenderedDirs().map(pathOf).sort());
  });

  it('lists every language a page has in the sitemap, and one address for a page without languages', () => {
    expect(languageVersions('/faq')).toEqual(['/en/faq', '/faq', '/fr/faq']);
    expect(languageVersions('/news/a', ['en', 'nl'])).toEqual(['/en/news/a', '/news/a']);
    expect(languageVersions('/terms')).toEqual(['/terms']);
  });
});

describe('links to pages with an address per language', () => {
  const svelteFiles = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return svelteFiles(path);
      return entry.name.endsWith('.svelte') ? [path] : [];
    });

  it.each([...svelteFiles('src/features'), ...svelteFiles('src/layout')])('%s keeps the visitor in their language', (file) => {
    const targets = [...readFileSync(file, 'utf8').matchAll(/(?:href="|goto\(['"`])(\/[^"'`]*)/g)].map((match) => match[1]);
    expect(targets.filter((target) => LOCALIZED_PATH.test(target)), 'use $localHref(path)').toEqual([]);
  });
});

describe('src/app.html', () => {
  const html = readFileSync('src/app.html', 'utf8');

  it('has the pieces that src/hooks.server.ts fills', () => {
    expect(html).toContain(`<html lang="${DEFAULT_LOCALE}">`);
    expect(html).toContain('/__LOCALIZED_PATH__/.test(');
  });

  it('reads the language as the app does', () => {
    expect(html).toContain(`localStorage.getItem('${LOCALE_STORAGE_KEY}')`);
    expect(html).toContain(`[${SUPPORTED_LOCALES.map((l) => `'${l}'`).join(', ')}]`);
    expect(html).toContain(`/^\\/(${PREFIXED_LOCALES.join('|')})(?=\\/|$)/`);
    expect(html).toContain(`: '${DEFAULT_LOCALE}';`);
  });
});
