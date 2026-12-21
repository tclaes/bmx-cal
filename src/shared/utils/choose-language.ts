import { locale, type Locale } from '../../i18n';

/** The visitor picks a language: shown now, remembered, and LanguageSuggestion no longer asks. */
export function chooseLanguage(code: Locale): void {
  locale.setLocale(code);
  // Set by src/app.html for a visitor without a choice. Not part of the i18n module: the
  // service worker's type check reads that one (through src/params.ts) and has no DOM.
  delete document.documentElement.dataset.suggestLang;
}
