import type { Handle } from '@sveltejs/kit/hooks';
import { DEFAULT_LOCALE, LOCALIZED_PATH, localeOfPath, translationsFor } from './i18n';

// Runs at build time only: the site is static, so this fills the HTML that the build writes
// (200.html and the prerendered pages). Vite inlines the VITE_* values.

const GA_BLOCK = /[ \t]*<!-- ga:start[\s\S]*?<!-- ga:end -->\n?/;
const PRECONNECT = /<!-- supabase-preconnect[^>]*-->/;
const DEFAULT_TITLE = '<!-- default-title -->';

/**
 * The Google Analytics config from VITE_GA_MEASUREMENT_ID, or no block at all when it is empty
 * (local dev, deploy previews). gtag.js itself is loaded after page load by
 * src/shared/utils/third-party-scripts.ts, which reads the same variable.
 */
function fillAnalyticsTag(html: string, measurementId: string): string {
  // analytics.ts reads the same raw value at runtime, so fail instead of trimming here.
  if (measurementId !== measurementId.trim()) {
    throw new Error('[hooks] VITE_GA_MEASUREMENT_ID has leading or trailing whitespace');
  }
  if (!measurementId) return html.replace(GA_BLOCK, '');
  return html.split('__GA_MEASUREMENT_ID__').join(measurementId);
}

/**
 * A preconnect to the Supabase host, so the first data requests do not wait for DNS, TCP and
 * TLS. `crossorigin` matches supabase-js's CORS fetches. Nothing when the URL is not set.
 */
function fillSupabasePreconnect(html: string, supabaseUrl: string): string {
  if (!supabaseUrl) return html.replace(PRECONNECT, '');
  let origin: string;
  try {
    origin = new URL(supabaseUrl).origin;
  } catch (error) {
    throw new Error(`[hooks] VITE_SUPABASE_URL is not a valid URL (${String(error)})`, { cause: error });
  }
  return html.replace(PRECONNECT, `<link rel="preconnect" href="${origin}" crossorigin />`);
}

/**
 * A prerendered page brings its own title (PageMeta); 200.html renders no page, so it gets the
 * Dutch home page's title.
 */
function fillDefaultTitle(html: string): string {
  // Only a page rendered with PageMeta has a <title> here.
  return html.replace(
    DEFAULT_TITLE,
    html.includes('<title>') ? '' : `<title>${translationsFor(DEFAULT_LOCALE).meta['/'].title}</title>`,
  );
}

/** The language of the address on `<html>`, and the addresses that have one for the inline script. */
function fillLanguage(html: string, path: string): string {
  return html
    .replace(`<html lang="${DEFAULT_LOCALE}">`, `<html lang="${localeOfPath(path) ?? DEFAULT_LOCALE}">`)
    .split('__LOCALIZED_PATH__')
    .join(LOCALIZED_PATH.source);
}

export const handle: Handle = ({ event, resolve }) =>
  resolve(event, {
    transformPageChunk: ({ html }) => {
      const withAnalytics = fillAnalyticsTag(html, import.meta.env.VITE_GA_MEASUREMENT_ID ?? '');
      const withPreconnect = fillSupabasePreconnect(withAnalytics, import.meta.env.VITE_SUPABASE_URL ?? '');
      return fillLanguage(fillDefaultTitle(withPreconnect), event.url.pathname);
    },
  });
