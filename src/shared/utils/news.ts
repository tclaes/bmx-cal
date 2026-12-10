import type { NewsArticle } from '@types';

/** The article's texts in the given language, falling back to its own columns. */
export function localizeArticle(article: NewsArticle, locale: 'nl' | 'fr' | 'en'): NewsArticle {
  const translation = article.translations?.[locale];
  return {
    ...article,
    title: translation?.title || article.title,
    excerpt: translation?.excerpt || article.excerpt,
    content: translation?.content || article.content,
  };
}
