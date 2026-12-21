import { building } from '$app/env';
import { NewsService } from '@core/services';
import { languageEntries, type PrefixedLocale } from '../../../../i18n';
import type { NewsArticle } from '@types';
import { error, type LoadEvent } from '@sveltejs/kit';
import { startsOnPrerenderedPage } from '../../../prerendered-start';

// Every article published at build time is prerendered in every language, so a shared link opens with
// the article in the HTML. 'auto' keeps the route in the app as well: an article published after
// the build is served by 200.html and loads in the browser. See src/routes/+layout.ts.
export const prerender = 'auto';
export const ssr = true;

const BUILD_LOAD_TIMEOUT_MS = 10_000;

export async function entries(): Promise<{ lang?: PrefixedLocale; slug: string }[]> {
  try {
    const articles = await NewsService.getPublishedArticles(AbortSignal.timeout(BUILD_LOAD_TIMEOUT_MS));
    return articles.flatMap(({ slug }) => languageEntries().map((entry) => ({ ...entry, slug })));
  } catch (error) {
    // The build must not fail on the database: the articles then load in the browser.
    console.warn('[prerender] Could not list the news articles; no article pages are built.', error);
    return [];
  }
}

/**
 * The article, read while building, and again when the browser starts on the prerendered page
 * (SvelteKit's `fetch` then answers from the response stored in the HTML, without a request).
 * Otherwise `null` at once: SvelteKit renders the page only once `load` is done, so the page
 * reads the article itself and shows a placeholder meanwhile (NewsArticlePage).
 */
export async function load({ params, url, fetch }: LoadEvent<{ slug: string }>): Promise<{ article: NewsArticle | null }> {
  if (building) return { article: await readWhileBuilding(params.slug, fetch) };
  if (!startsOnPrerenderedPage(url)) return { article: null };
  try {
    return { article: await NewsService.getArticleBySlug(params.slug, fetch) };
  } catch (err) {
    console.warn(`[news] Could not read the article ${params.slug}; the page loads it in the browser.`, err);
    return { article: null };
  }
}

/**
 * A build read that fails, or finds no article, builds no page for it (prerender.handleHttpError in
 * vite.config.ts warns for /news/ addresses): an HTML page with only the placeholder would reach
 * crawlers. The address then gets 200.html, and the app loads the article in the browser.
 */
async function readWhileBuilding(slug: string, fetchFn: typeof fetch): Promise<NewsArticle> {
  let article: NewsArticle | null;
  try {
    article = await NewsService.getArticleBySlug(slug, fetchFn, AbortSignal.timeout(BUILD_LOAD_TIMEOUT_MS));
  } catch (err) {
    console.warn(`[prerender] Could not read the article ${slug}; it is not built.`, err);
    error(503, `Could not read the news article ${slug}`);
  }
  if (!article) error(404, `News article ${slug} is not published`);
  return article;
}
