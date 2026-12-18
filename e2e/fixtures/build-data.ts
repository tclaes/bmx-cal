import type { NewsArticle } from '../../src/types';

// Public data the build reads while prerendering (e2e/build-with-backend.ts serves it), so the
// no-JavaScript checks can find it in the HTML. Browser requests are mocked per test as usual.

export const BUILD_ARTICLE: NewsArticle = {
  id: 'build-news-1',
  title: 'Built into the page',
  slug: 'built-into-the-page',
  excerpt: 'This article was read while the site was built.',
  content: '# Built into the page',
  author: 'BMX Kalender',
  published: true,
  published_at: '2025-02-01T10:00:00Z',
  created_at: '2025-02-01T10:00:00Z',
  updated_at: '2025-02-01T10:00:00Z',
};

/** Rows per table, as Supabase's REST API returns them. */
export const BUILD_TABLES: Record<string, unknown[]> = {
  news: [BUILD_ARTICLE],
};
