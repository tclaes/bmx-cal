import type { NewsArticle } from '../../src/types';
import { futureDate, makeEvent, makeEventType } from './factories.ts';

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

export const BUILD_EVENT_TYPE = makeEventType({ id: 'build-type-1', name: 'Cycling Vlaanderen' });

export const BUILD_EVENT = makeEvent({
  id: 'build-event-1',
  title: 'Race of the build',
  location: 'Zolder',
  location_id: 'build-track-1',
  location_details: {
    id: 'build-track-1',
    name: 'Zolder',
    address: 'Terlaemen 30',
    city: 'Heusden-Zolder',
    postal_code: '3550',
    country: 'Belgium',
    maps_url: null,
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-01T00:00:00Z',
  },
  date: futureDate(10),
  start_time: '10:00:00',
  event_type_id: BUILD_EVENT_TYPE.id,
  event_type: BUILD_EVENT_TYPE,
  updated_at: '2025-02-03T00:00:00Z',
});

export const BUILD_SAME_TRACK_EVENT = makeEvent({
  id: 'build-event-2',
  title: 'Second round of the build',
  location: 'Zolder',
  location_id: BUILD_EVENT.location_id,
  location_details: BUILD_EVENT.location_details,
  date: futureDate(20),
});

/** Past races are left out of the home page's HTML. */
export const BUILD_PAST_EVENT = makeEvent({ id: 'build-event-past', title: 'Race before the build', date: futureDate(-30) });

/** Rows per table, as Supabase's REST API returns them. */
export const BUILD_TABLES: Record<string, unknown[]> = {
  news: [BUILD_ARTICLE],
  events: [BUILD_PAST_EVENT, BUILD_EVENT, BUILD_SAME_TRACK_EVENT],
  event_types: [BUILD_EVENT_TYPE],
};
