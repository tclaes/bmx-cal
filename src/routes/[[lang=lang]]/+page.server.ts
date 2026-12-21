import { EventsService } from '@core/services';
import { isPast, todayIso } from '@features/calendar/visible-events';
import { languageEntries } from '../../i18n';
import type { EventType, EventWithDetails } from '@types';

// Prerendered at build time with the public races of that moment (read with the anon key, so
// RLS keeps team events out), so crawlers and the first paint get the list. The page loads the
// races again in the browser (EventList), so changes show without a deploy. See
// src/routes/+layout.ts.
export const prerender = true;
export const ssr = true;
export const entries = languageEntries;

const BUILD_LOAD_TIMEOUT_MS = 10_000;

interface PublicCalendar {
  events: EventWithDetails[];
  eventTypes: EventType[];
}

export async function load(): Promise<PublicCalendar> {
  const signal = AbortSignal.timeout(BUILD_LOAD_TIMEOUT_MS);
  try {
    const [events, eventTypes] = await Promise.all([
      EventsService.getAllEvents(signal),
      EventsService.getEventTypes(signal),
    ]);
    // Only what the default filters show: past races would make the HTML much larger.
    const today = todayIso();
    return { events: events.filter(event => !isPast(event, today)), eventTypes };
  } catch (error) {
    // The build must not fail on the database: the page then loads the races in the browser.
    console.warn('[prerender] Could not load the races; / is built without them.', error);
    return { events: [], eventTypes: [] };
  }
}
