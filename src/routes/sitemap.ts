import { SITE_URL } from '@shared/utils';
import { localizedPath, SUPPORTED_LOCALES, type Locale } from '../i18n';

/** The prerendered content pages, by their Dutch address (page-meta.scan.test.ts keeps the list complete). */
export const CONTENT_PAGES = [
  '/',
  '/about',
  '/guide',
  '/faq',
  '/race-day',
  '/tracks',
  '/news',
  '/privacy-policy',
  '/terms',
] as const;

export interface SitemapEntry {
  path: string;
  /** When the page's content last changed, as an ISO date-time. */
  lastmod?: string;
}

/** The addresses of a page in the given languages; just the path for a page with one address. */
export function languageVersions(path: string, locales: readonly Locale[] = SUPPORTED_LOCALES): string[] {
  return [...new Set(locales.map((locale) => localizedPath(path, locale)))];
}

function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function buildSitemap(entries: readonly SitemapEntry[]): string {
  const urls = entries.map(({ path, lastmod }) => {
    const loc = `<loc>${escapeXml(new URL(path, SITE_URL).href)}</loc>`;
    return `  <url>${loc}${lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : ''}</url>`;
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}
