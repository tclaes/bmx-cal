import { NewsService } from '@core/services';
import { articleLocales } from '@shared/utils';
import { BUILD_LOAD_TIMEOUT_MS, racesOfTheBuild } from '../build-races';
import { buildSitemap, CONTENT_PAGES, languageVersions, type SitemapEntry } from '../sitemap';

// Written to build/sitemap.xml at build time: the content pages and news articles in every
// language they have, plus every race that gets a page in the same build.
export const prerender = true;

async function newsEntries(): Promise<SitemapEntry[]> {
  try {
    const articles = await NewsService.getPublishedArticles(AbortSignal.timeout(BUILD_LOAD_TIMEOUT_MS));
    return articles.flatMap((article) =>
      languageVersions(`/news/${article.slug}`, articleLocales(article)).map((path) => ({ path, lastmod: article.updated_at })),
    );
  } catch (error) {
    console.warn('[prerender] Could not list the news articles; the sitemap is built without them.', error);
    return [];
  }
}

export async function GET(): Promise<Response> {
  const [races, news] = await Promise.all([racesOfTheBuild(), newsEntries()]);
  const sitemap = buildSitemap([
    ...CONTENT_PAGES.flatMap((page) => languageVersions(page)).map((path) => ({ path })),
    ...news,
    ...races.map(({ id, updated_at }) => ({ path: `/events/${id}`, lastmod: updated_at })),
  ]);
  return new Response(sitemap, { headers: { 'content-type': 'application/xml' } });
}
