import { writable, derived } from 'svelte/store';
import type { MetaPath, Translations } from './types';
import { en } from './locales/en';
import { nl } from './locales/nl';
import { fr } from './locales/fr';
import { DEFAULT_LOCALE, localeOfPath, localizedPath } from './paths';

export * from './paths';
export type { MetaPath, Translations };
export type Locale = 'en' | 'nl' | 'fr';

/** Where the chosen language is kept (also read by the inline script in src/app.html). */
export const LOCALE_STORAGE_KEY = 'bmx-locale';

const locales: Record<Locale, Translations> = { en, nl, fr };

/** Every locale the app supports, in the order the language switch lists them (the order of `locales`). */
export const SUPPORTED_LOCALES = Object.keys(locales) as readonly Locale[];

export function isLocale(value: unknown): value is Locale {
  return SUPPORTED_LOCALES.includes(value as Locale);
}

function savedLocale(): string | null {
  try {
    return localStorage.getItem(LOCALE_STORAGE_KEY);
  } catch (error) {
    // Storage can be blocked (privacy settings); the browser language still applies.
    console.warn('[i18n] Could not read the saved language.', error);
    return null;
  }
}

function detectLocale(): Locale {
  const stored = savedLocale();
  if (isLocale(stored)) return stored;

  const browser = navigator.language.slice(0, 2).toLowerCase();
  if (browser === 'nl') return 'nl';
  if (browser === 'fr') return 'fr';
  return 'en';
}

function createLocaleStore() {
  // Starts in the language of prerendered HTML without a prefix, so the first render matches it.
  const { subscribe, set } = writable<Locale>(DEFAULT_LOCALE);

  return {
    subscribe,
    /** At the start: the language of the address, or else the visitor's own. */
    init() {
      set(localeOfPath(location.pathname) ?? detectLocale());
    },
    /** Shows a language without remembering it, such as that of the page's address. */
    show: set,
    /** The visitor's choice: shown now and remembered for the next visit. */
    setLocale(locale: Locale) {
      localStorage.setItem(LOCALE_STORAGE_KEY, locale);
      // Set by src/app.html for a visitor without a choice: hides LanguageSuggestion.
      delete document.documentElement.dataset.suggestLang;
      set(locale);
    },
  };
}

export const locale = createLocaleStore();

export const t = derived(locale, ($locale) => locales[$locale]);

/** The address of an in-app page in the current language: `$localHref('/faq')` → `/fr/faq`. */
export const localHref = derived(locale, ($locale) => (path: string) => localizedPath(path, $locale));

/** The texts of one language, whatever the current one is. */
export function translationsFor(locale: Locale): Translations {
  return locales[locale];
}

export function interpolate(str: string, vars: Record<string, string | number>): string {
  return str.replace(/\{(\w+)\}/g, (_, key) => String(vars[key] ?? `{${key}}`));
}
