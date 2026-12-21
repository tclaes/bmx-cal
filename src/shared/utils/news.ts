import { SUPPORTED_LOCALES, type Locale } from '../../i18n';
import type { NewsArticle } from '@types';

/** The languages the article is written in: English (its own columns) and those with a translated text. */
export function articleLocales(article: NewsArticle): Locale[] {
  return SUPPORTED_LOCALES.filter((locale) => locale === 'en' || article.translations?.[locale]?.content);
}

/**
 * The article's texts in the given language, falling back per field to its own columns.
 * An empty excerpt is kept, to hide it; an empty title or content falls back.
 */
export function localizeArticle(article: NewsArticle, locale: Locale): NewsArticle {
  const translation = article.translations?.[locale];
  return {
    ...article,
    title: translation?.title || article.title,
    excerpt: translation?.excerpt ?? article.excerpt,
    content: translation?.content || article.content,
  };
}
