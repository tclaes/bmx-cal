import { supabase, publicRest } from '@data';
import type { NewsArticle } from '@types';

export class NewsService {
  /** `signal` lets the build give up on an unreachable database (src/routes/[[lang=lang]]/news/+page.server.ts). */
  static async getPublishedArticles(signal?: AbortSignal): Promise<NewsArticle[]> {
    let query = supabase.from('news').select('*').eq('published', true).order('published_at', { ascending: false });
    if (signal) query = query.abortSignal(signal);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  }

  /**
   * The published article with this slug. The prerendered article page passes SvelteKit's
   * `fetch`, so the response read while building is stored in the HTML and the browser reuses
   * it when the page starts, without a request (src/routes/[[lang=lang]]/news/[slug]/+page.ts).
   */
  static async getArticleBySlug(
    slug: string,
    fetchFn: typeof fetch = fetch,
    signal?: AbortSignal,
  ): Promise<NewsArticle | null> {
    const query = new URLSearchParams({ select: '*', slug: `eq.${slug}`, published: 'eq.true', limit: '1' });
    const response = await fetchFn(`${publicRest.url}/news?${query}`, { headers: publicRest.headers, signal });
    if (!response.ok) throw new Error(`Reading the article failed with status ${response.status}`);
    const [article] = (await response.json()) as NewsArticle[];
    return article ?? null;
  }
}
