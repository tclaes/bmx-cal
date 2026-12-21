import type { EventWithDetails } from '@types';
import { isPast, todayIso } from './visible-events';

const MAX_RELATED = 5;

/** What the build stores in a race page's HTML (src/routes/events/[id]/race.json). */
export interface BuiltRace {
  race: EventWithDetails;
  /** The upcoming races the page shows under it, as they were in the build. */
  upcoming: EventWithDetails[];
}

export interface RelatedRaces {
  /** The next races at the same track. */
  atTrack: EventWithDetails[];
  /** The next races of the same type at other tracks. */
  ofType: EventWithDetails[];
}

const place = (event: EventWithDetails): string => (event.location ?? '').trim().toLowerCase();

/** False for a race whose place is not known yet; the import stores "TBD" then. */
export function hasKnownPlace(event: EventWithDetails): boolean {
  return place(event) !== '' && place(event) !== 'tbd';
}

function isSameTrack(a: EventWithDetails, b: EventWithDetails): boolean {
  if (!hasKnownPlace(a) || !hasKnownPlace(b)) return false;
  if (a.location_id && b.location_id) return a.location_id === b.location_id;
  return place(a) === place(b);
}

/** Picks the public upcoming races to show with `race` from `events`, soonest first. */
export function relatedRaces(
  race: EventWithDetails,
  events: EventWithDetails[],
  today: string = todayIso(),
): RelatedRaces {
  const others = events
    .filter(
      (event) =>
        event.id !== race.id && event.team_id === null && event.status !== 'cancelled' && !isPast(event, today),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  return {
    atTrack: others.filter((event) => isSameTrack(event, race)).slice(0, MAX_RELATED),
    ofType: others
      .filter(
        (event) =>
          race.event_type_id !== null && event.event_type_id === race.event_type_id && !isSameTrack(event, race),
      )
      .slice(0, MAX_RELATED),
  };
}
