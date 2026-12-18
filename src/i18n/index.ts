import { writable, derived } from 'svelte/store';
import type { MetaPath, Translations } from './types';
import { en } from './locales/en';
import { nl } from './locales/nl';
import { fr } from './locales/fr';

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

/**
 * The language of prerendered HTML (URLs carry no language yet). The store starts in it, so the
 * browser's first render matches the HTML; `init()` then switches to the visitor's language.
 */
export const PRERENDER_LOCALE: Locale = 'nl';

function createLocaleStore() {
  const { subscribe, set } = writable<Locale>(PRERENDER_LOCALE);

  return {
    subscribe,
    init() {
      set(detectLocale());
    },
    setLocale(locale: Locale) {
      localStorage.setItem(LOCALE_STORAGE_KEY, locale);
      set(locale);
    },
  };
}

export const locale = createLocaleStore();

export const t = derived(locale, ($locale) => locales[$locale]);

export function interpolate(str: string, vars: Record<string, string | number>): string {
  return str.replace(/\{(\w+)\}/g, (_, key) => String(vars[key] ?? `{${key}}`));
}
