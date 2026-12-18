import { supabase } from '@data';
import type { NewsArticle } from '@types';

export class NewsService {
  /** `signal` lets the build give up on an unreachable database (src/routes/news/+page.server.ts). */
  static async getPublishedArticles(signal?: AbortSignal): Promise<NewsArticle[]> {
    let query = supabase.from('news').select('*').eq('published', true).order('published_at', { ascending: false });
    if (signal) query = query.abortSignal(signal);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  }

  static async getArticleBySlug(slug: string): Promise<NewsArticle | null> {
    const { data, error } = await supabase
      .from('news')
      .select('*')
      .eq('slug', slug)
      .eq('published', true)
      .maybeSingle();
    if (error) throw error;
    return data;
  }
}
