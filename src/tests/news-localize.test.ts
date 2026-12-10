import { describe, it, expect } from 'vitest';
import { localizeArticle } from '@shared/utils';
import type { NewsArticle } from '@types';

const article: NewsArticle = {
  id: '1',
  title: 'Title',
  slug: 'slug',
  excerpt: 'Excerpt',
  content: 'Content',
  translations: { nl: { title: 'Titel', content: 'Inhoud' } },
  author: 'BMX Kalender',
  published: true,
  published_at: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

describe('localizeArticle', () => {
  it('uses the translation, falling back per field', () => {
    expect(localizeArticle(article, 'nl')).toMatchObject({ title: 'Titel', excerpt: 'Excerpt', content: 'Inhoud' });
  });

  it('lets an empty excerpt hide the English one, but not an empty title', () => {
    const translations = { nl: { title: '', excerpt: '' } };
    expect(localizeArticle({ ...article, translations }, 'nl')).toMatchObject({ title: 'Title', excerpt: '' });
  });

  it.each([null, undefined])('keeps the article when translations is %s', (translations) => {
    expect(localizeArticle({ ...article, translations }, 'fr')).toMatchObject({ title: 'Title', content: 'Content' });
  });
});
