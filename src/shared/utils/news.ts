import type { NewsArticle } from '@types';

/**
 * The article's texts in the given language, falling back per field to its own columns.
 * An empty excerpt is kept, to hide it; an empty title or content falls back.
 */
export function localizeArticle(article: NewsArticle, locale: 'nl' | 'fr' | 'en'): NewsArticle {
  const translation = article.translations?.[locale];
  return {
    ...article,
    title: translation?.title || article.title,
    excerpt: translation?.excerpt ?? article.excerpt,
    content: translation?.content || article.content,
  };
}
