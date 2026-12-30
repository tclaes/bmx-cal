import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PREFIXED_LOCALES } from '../i18n';

// Netlify answers 404 for an address without a file or a line in static/_redirects, so every
// page that the build does not (always) write as a file needs a line that starts the app.

const routesDir = 'src/routes';

/** The addresses of pages without `prerender = true`, as Netlify patterns (`[id]` becomes `*`, `[[lang=lang]]` a line per language). */
function appOnlyPatterns(dir = routesDir): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return appOnlyPatterns(path);
    if (entry.name !== '+page.svelte') return [];
    const load = ['+page.ts', '+page.server.ts'].map((file) => join(dir, file)).filter((file) => existsSync(file));
    if (load.some((file) => /export const prerender = true/.test(readFileSync(file, 'utf8')))) return [];
    const LANG = '/[[lang=lang]]';
    const pattern = dir.slice(routesDir.length).replace(/\/\[\w+\]/g, '/*');
    if (!pattern.startsWith(LANG)) return [pattern];
    return ['', ...PREFIXED_LOCALES.map((locale) => `/${locale}`)].map((prefix) => pattern.replace(LANG, prefix));
  });
}

const rules = readFileSync('static/_redirects', 'utf8')
  .split('\n')
  .filter((line) => line.trim() !== '' && !line.startsWith('#'))
  .map((line) => line.trim().split(/\s+/));

const shellRules = rules.filter(([, to]) => to === '/200.html');

describe('static/_redirects', () => {
  it('starts the app on exactly the pages that are not prerendered', () => {
    const patterns = appOnlyPatterns();
    expect(patterns).toContain('/events/*');
    expect(shellRules.map(([from]) => from).sort()).toEqual(patterns.sort());
    expect(shellRules.every(([, , status]) => status === '200')).toBe(true);
  });

  it('sends every address of the old domain to the same path on bmxkalender.be, before any other rule', () => {
    const hosts = ['bmx-calendar.online', 'www.bmx-calendar.online'];
    const expected = hosts.flatMap((host) =>
      ['http', 'https'].map((scheme) => [`${scheme}://${host}/*`, 'https://bmxkalender.be/:splat', '301!']),
    );
    expect(rules.slice(0, expected.length)).toEqual(expected);
  });

  it('has no catch-all, so unknown addresses get 404.html with status 404', () => {
    expect(rules.map(([from]) => from)).not.toContain('/*');
    expect(existsSync(join(routesDir, '404/+page.svelte'))).toBe(true);
  });
});
