import { defineParams } from '@sveltejs/kit/params';
import { PREFIXED_LOCALES } from './i18n';

export const params = defineParams({
  /** The language prefix of a public page: /fr/faq, /en/faq. Dutch has none (src/i18n/paths.ts). */
  lang: (param) => PREFIXED_LOCALES.find((locale) => locale === param),
});
