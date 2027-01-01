import { getRaceTypeKey, SITE_URL, type RaceTypeKey } from '@shared/utils';
import type { EventWithDetails } from '@types';
import { hasKnownPlace } from './related-races';

/** Local time without an offset: search engines read it in the time zone of the event's place. */
function dateTime(date: string, time: string | null): string {
  return time ? `${date}T${time.slice(0, 8)}` : date;
}

/** The federation behind each series. A 3 Nations Cup race and a team's own type name none. */
const ORGANIZERS: Partial<Record<RaceTypeKey, { name: string; url?: string }>> = {
  wc: { name: 'Union Cycliste Internationale', url: 'https://www.uci.org' },
  ec: { name: 'Union Européenne de Cyclisme', url: 'https://www.uec.ch' },
  tc: { name: 'Belgian Cycling', url: 'https://www.belgiancycling.be' },
  cv: { name: 'Cycling Vlaanderen', url: 'https://cycling.vlaanderen' },
  cw: { name: 'Fédération Cycliste Wallonie-Bruxelles' },
};

function raceOrganizer(event: EventWithDetails) {
  const type = event.event_type;
  // A team's own type is not a federation series, whatever its name.
  if (!type || type.team_id) return undefined;
  // The short code survives a renamed built-in type (same order as getTypeStyle).
  const organizer = ORGANIZERS[getRaceTypeKey(type.short_code)] ?? ORGANIZERS[getRaceTypeKey(type.name)];
  return organizer && { '@type': 'Organization', ...organizer };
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
    // A race without an end date ends the day it starts. The time only when it is known.
    endDate: dateTime(event.end_date ?? event.date, event.end_time),
    eventStatus: `https://schema.org/${event.status === 'cancelled' ? 'EventCancelled' : 'EventScheduled'}`,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: hasKnownPlace(event) ? racePlace(event) : undefined,
    organizer: raceOrganizer(event),
    image: `${SITE_URL}/bmx-calendar.png`,
    url: `${SITE_URL}/events/${event.id}`,
  };
  // "</script>" in a title or description must not end the element.
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
