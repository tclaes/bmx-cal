import { SITE_URL } from '@shared/utils';
import type { EventWithDetails } from '@types';
import { hasKnownPlace } from './related-races';

/** Local time without an offset: search engines read it in the time zone of the event's place. */
function dateTime(date: string, time: string | null): string {
  return time ? `${date}T${time.slice(0, 8)}` : date;
}

function racePlace(event: EventWithDetails) {
  const details = event.location_details;
  return {
    '@type': 'Place',
    name: details?.name ?? event.location,
    address: {
      '@type': 'PostalAddress',
      streetAddress: details?.address ?? undefined,
      postalCode: details?.postal_code ?? undefined,
      addressLocality: details?.city ?? event.location,
      addressCountry: details?.country ?? undefined,
    },
  };
}

/** The race as schema.org/SportsEvent JSON-LD, safe to put inside a `<script>` element. */
export function raceStructuredData(event: EventWithDetails, texts: { title: string; summary: string }): string {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'SportsEvent',
    name: texts.title,
    description: event.description || texts.summary,
    sport: 'BMX racing',
    startDate: dateTime(event.date, event.start_time),
    // Only an end the race really has: a start time without an end time says nothing about it.
    endDate: event.end_date || event.end_time ? dateTime(event.end_date ?? event.date, event.end_time) : undefined,
    eventStatus: `https://schema.org/${event.status === 'cancelled' ? 'EventCancelled' : 'EventScheduled'}`,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: hasKnownPlace(event) ? racePlace(event) : undefined,
    image: `${SITE_URL}/bmx-calendar.png`,
    url: `${SITE_URL}/events/${event.id}`,
  };
  // "</script>" in a title or description must not end the element.
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
