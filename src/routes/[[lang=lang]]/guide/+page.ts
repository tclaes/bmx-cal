import { languageEntries } from '../../../i18n';

// Prerendered at build time, once per language: the page is real HTML for crawlers and a fast
// first paint, and the app takes over in the browser. See src/routes/+layout.ts.
export const prerender = true;
export const ssr = true;
export const entries = languageEntries;
