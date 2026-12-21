import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { en } from '../i18n/locales/en';
import { nl } from '../i18n/locales/nl';
import { fr } from '../i18n/locales/fr';
import { CONTENT_PAGES } from '../routes/sitemap';
import { LOCALE_STORAGE_KEY, PRERENDER_LOCALE, SUPPORTED_LOCALES } from '../i18n';

// Prerendered pages are what crawlers read: each has translated meta, and src/app.html's inline
// language check follows the app's own rule.

const routesDir = 'src/routes';

function prerenderedPaths(dir = routesDir): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return prerenderedPaths(path);
    if (entry.name !== '+page.ts' && entry.name !== '+page.server.ts') return [];
    if (!/export const prerender = true/.test(readFileSync(path, 'utf8'))) return [];
    const route = dir.slice(routesDir.length) || '/';
    // The not-found page has no address of its own; NotFoundPage sets its title and noindex.
    return route === '/404' ? [] : [route];
  });
}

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
    const paths = prerenderedPaths();
    expect(paths.length).toBeGreaterThan(0);
    for (const path of paths) {
      expect(Object.keys(nl.meta), path).toContain(path);
      const page = join(routesDir, path, '+page.svelte');
      expect(readFileSync(page, 'utf8'), page).toContain(`<PageMeta path="${path}" />`);
    }
  });

  it('lists every prerendered page in the sitemap', () => {
    expect([...CONTENT_PAGES].sort()).toEqual(prerenderedPaths().sort());
  });
});

describe('src/app.html', () => {
  const html = readFileSync('src/app.html', 'utf8');

  it('is in the prerender language', () => {
    expect(html).toContain(`<html lang="${PRERENDER_LOCALE}">`);
  });

  it('detects the language as the app does before hiding the page', () => {
    expect(html).toContain(`localStorage.getItem('${LOCALE_STORAGE_KEY}')`);
    expect(html).toContain(`[${SUPPORTED_LOCALES.map((l) => `'${l}'`).join(', ')}]`);
    expect(html).toContain(`visitorLocale !== '${PRERENDER_LOCALE}'`);
  });
});
