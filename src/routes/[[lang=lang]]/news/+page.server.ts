import { NewsService } from '@core/services';
import { languageEntries } from '../../../i18n';
import type { NewsArticle } from '@types';

// Prerendered at build time with the published articles of that moment, so the list is in the
// HTML; the page loads them again in the browser (NewsPage), so new articles show without a
// deploy. See src/routes/+layout.ts.
export const prerender = true;
export const ssr = true;
export const entries = languageEntries;

const BUILD_LOAD_TIMEOUT_MS = 10_000;

export async function load(): Promise<{ articles: NewsArticle[] }> {
  try {
    return { articles: await NewsService.getPublishedArticles(AbortSignal.timeout(BUILD_LOAD_TIMEOUT_MS)) };
  } catch (error) {
    // The build must not fail on the database: the page then loads the list in the browser.
    console.warn('[prerender] Could not load the news articles; /news is built without them.', error);
    return { articles: [] };
  }
}
