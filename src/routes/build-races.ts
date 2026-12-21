import { EventsService } from '@core/services';
import { todayIso } from '@features/calendar/visible-events';
import type { EventWithDetails } from '@types';

/** How long the build waits for the database before it goes on without the data. */
export const BUILD_LOAD_TIMEOUT_MS = 10_000;

/** The same day a year ago: older races get no page of their own in the build. */
export function oneYearBefore(today: Date): string {
  return todayIso(new Date(today.getFullYear() - 1, today.getMonth(), today.getDate()));
}

let races: Promise<EventWithDetails[]> | undefined;

/**
 * The races that get a prerendered page: public ones (read with the anon key, so RLS keeps team
 * events out), upcoming and of the past 12 months. Read once per build for all race pages and
 * the sitemap. Empty, with a warning, when the database cannot be read: the build must not fail
 * on it, and the races then load in the browser.
 */
export function racesOfTheBuild(): Promise<EventWithDetails[]> {
  return (races ??= readRaces());
}

async function readRaces(): Promise<EventWithDetails[]> {
  try {
    return await EventsService.getEventsFrom(oneYearBefore(new Date()), AbortSignal.timeout(BUILD_LOAD_TIMEOUT_MS));
  } catch (error) {
    console.warn('[prerender] Could not load the races; no race pages are built.', error);
    return [];
  }
}
