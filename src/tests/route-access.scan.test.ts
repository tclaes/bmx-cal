import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { footerLinks, navItems } from '@config';

// Every page is a src/routes/<path>/+page.svelte. A page behind an access rule wraps its
// content in <RequireAccess access="...">; links to it must carry the same rule.
const ROUTES = 'src/routes';

function pages(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return pages(path);
    return entry.name === '+page.svelte' ? [path] : [];
  });
}

const routeAccess = new Map(
  pages(ROUTES).map((file) => {
    const path = `/${relative(ROUTES, file).replace(/\/?\+page\.svelte$/, '').replace(/^\[\[lang=lang\]\]\/?/, '')}`;
    const access = /<RequireAccess access="(\w+)"/.exec(readFileSync(file, 'utf8'))?.[1] ?? 'public';
    return [path, access] as const;
  }),
);

describe('route access', () => {
  it('finds the pages and their rules', () => {
    expect(routeAccess.get('/')).toBe('public');
    expect(routeAccess.get('/admin')).toBe('admin');
    expect(routeAccess.get('/profile')).toBe('authenticated');
    expect(routeAccess.get('/team-manager')).toBe('teamManager');
  });

  it.each(navItems.map((i) => [i.href, i] as const))('nav link %s has the same access rule as its page', (href, item) => {
    expect(routeAccess.has(href)).toBe(true);
    expect(item.access ?? 'public').toBe(routeAccess.get(href));
  });

  const internal = footerLinks.filter((l) => !l.external);
  it.each(internal.map((l) => [l.href, l] as const))('footer link %s is a page with the same access rule', (href, link) => {
    expect(routeAccess.has(href)).toBe(true);
    expect(link.access ?? 'public').toBe(routeAccess.get(href));
  });
});
