import { browser, building } from '$app/env';
import { NewsService } from '@core/services';
import type { NewsArticle } from '@types';
import type { LoadEvent } from '@sveltejs/kit';

// Every article published at build time is prerendered (in Dutch), so a shared link opens with
// the article in the HTML. 'auto' keeps the route in the app as well: an article published after
// the build is served by 200.html and loads in the browser. See src/routes/+layout.ts.
export const prerender = 'auto';
export const ssr = true;

const BUILD_LOAD_TIMEOUT_MS = 10_000;

export async function entries(): Promise<{ slug: string }[]> {
  try {
    const articles = await NewsService.getPublishedArticles(AbortSignal.timeout(BUILD_LOAD_TIMEOUT_MS));
    return articles.map(({ slug }) => ({ slug }));
  } catch (error) {
    // The build must not fail on the database: the articles then load in the browser.
    console.warn('[prerender] Could not list the news articles; no article pages are built.', error);
    return [];
  }
}

// Only the first load in the browser can be the start of a prerendered page.
let firstBrowserLoad = true;

/**
 * True while the browser starts on this article's prerendered HTML, which holds the response the
 * build read (SvelteKit stores it in a `script[data-sveltekit-fetched]` tag). Not on the fallback
 * page (200.html) or a page rendered without it (the preview server renders addresses the build
 * did not), and not for a later load (a navigation in the app).
 */
function startsOnPrerenderedPage(url: URL): boolean {
  if (!browser || !firstBrowserLoad) return false;
  firstBrowserLoad = false;
  return location.pathname === url.pathname && document.querySelector('script[data-sveltekit-fetched]') !== null;
}

/**
 * The article, read while building, and again when the browser starts on the prerendered page
 * (SvelteKit's `fetch` then answers from the response stored in the HTML, without a request).
 * Otherwise `null` at once: SvelteKit renders the page only once `load` is done, so the page
 * reads the article itself and shows a placeholder meanwhile (NewsArticlePage).
 */
export async function load({ params, url, fetch }: LoadEvent<{ slug: string }>): Promise<{ article: NewsArticle | null }> {
  if (!building && !startsOnPrerenderedPage(url)) return { article: null };
  try {
    const signal = building ? AbortSignal.timeout(BUILD_LOAD_TIMEOUT_MS) : undefined;
    return { article: await NewsService.getArticleBySlug(params.slug, fetch, signal) };
  } catch (error) {
    console.warn(`[news] Could not read the article ${params.slug}; the page loads it in the browser.`, error);
    return { article: null };
  }
}
