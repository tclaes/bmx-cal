import type { Locale } from '.';

// The language in the URL. Public content pages have one address per language: Dutch without a
// prefix (/faq), French and English with one (/fr/faq, /en/faq). Every other page (sign-in,
// profile, races, the legal texts) has a single address and shows in the visitor's language.
// The routes behind these addresses are in src/routes/[[lang=lang]]/.

/** The language of an address without a prefix, and so of prerendered HTML by default. */
export const DEFAULT_LOCALE = 'nl' satisfies Locale;

/** The languages that carry a prefix in the URL. */
export type PrefixedLocale = Exclude<Locale, typeof DEFAULT_LOCALE>;
export const PREFIXED_LOCALES: readonly PrefixedLocale[] = ['fr', 'en'];

/** Pages with an address per language, as Dutch paths. src/hooks.server.ts puts it in src/app.html too. */
export const LOCALIZED_PATH = /^\/((about|faq|guide|news(\/[^/]+)?|race-day|tracks)\/?)?$/;

const PREFIX = new RegExp(`^/(${PREFIXED_LOCALES.join('|')})(?=/|$)`);

/** The path without its language: `/fr/faq` → `/faq`, `/fr` → `/`. Other paths stay as they are. */
export function unlocalizedPath(path: string): string {
  return path.replace(PREFIX, '') || '/';
}

/** The language an address carries, or null for a page without an address per language. */
export function localeOfPath(path: string): Locale | null {
  if (!LOCALIZED_PATH.test(unlocalizedPath(path))) return null;
  return (PREFIX.exec(path)?.[1] as PrefixedLocale | undefined) ?? DEFAULT_LOCALE;
}

/** The same page in another language. A page without an address per language keeps its path. */
export function localizedPath(path: string, locale: Locale): string {
  const plain = unlocalizedPath(path);
  if (!LOCALIZED_PATH.test(plain)) return path;
  if (locale === DEFAULT_LOCALE) return plain;
  return plain === '/' ? `/${locale}` : `/${locale}${plain}`;
}

/** The `lang` route parameter for every language, for the `entries` of a prerendered page. */
export function languageEntries(): { lang?: PrefixedLocale }[] {
  return [{}, ...PREFIXED_LOCALES.map((lang) => ({ lang }))];
}
