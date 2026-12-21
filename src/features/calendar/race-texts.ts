import { formatLongDate, getRaceTypeKey, type RaceView } from '@shared/utils';
import type { EventType, EventWithDetails } from '@types';
import { interpolate, type Translations } from '../../i18n';
import { hasKnownPlace } from './related-races';

/** What a race of this type is, or '' for a type without an explanation (such as a team's own type). */
export function raceTypeExplanation(type: EventType | null, tr: Translations): string {
  if (type?.name.trim().toLowerCase() === 'training') return tr.raceTypes.training;
  const key = getRaceTypeKey(type?.name);
  return key === 'unknown' ? '' : tr.raceTypes[key];
}

/** One sentence with the race's type, date and place: the meta description, and the text of a race without one. */
export function raceSummary(
  event: EventWithDetails,
  view: Pick<RaceView, 'title' | 'locationLabel'>,
  tr: Translations,
): string {
  const { summary, summaryType, summaryOn, summaryFromTo, summaryPlace } = tr.racePage;
  const lastsDays = event.end_date !== null && event.end_date !== event.date;
  return interpolate(summary, {
    title: view.title,
    type: event.event_type ? interpolate(summaryType, { type: event.event_type.name }) : '',
    when: lastsDays
      ? interpolate(summaryFromTo, { start: formatLongDate(event.date), end: formatLongDate(event.end_date!) })
      : interpolate(summaryOn, { date: formatLongDate(event.date) }),
    place: hasKnownPlace(event) ? interpolate(summaryPlace, { place: view.locationLabel }) : '',
  });
}

/** The track on Google Maps: the stored link, or a search for the place. */
export function raceMapsUrl(event: EventWithDetails): string {
  return (
    event.location_details?.maps_url ??
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`
  );
}

/** The street and town of the race's track, or '' when it has no address. */
export function trackAddress(event: EventWithDetails): string {
  const { address, postal_code, city } = event.location_details ?? {};
  if (!address) return '';
  const town = [postal_code, city].filter(Boolean).join(' ');
  // Some stored addresses already end with the town.
  return !town || (city && address.includes(city)) ? address : `${address}, ${town}`;
}
