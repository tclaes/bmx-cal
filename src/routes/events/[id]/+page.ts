import { building } from '$app/env';
import { error, type LoadEvent } from '@sveltejs/kit';
import type { BuiltRace } from '@features/calendar/related-races';
import { racesOfTheBuild } from '../../build-races';
import { startsOnPrerenderedPage } from '../../prerendered-start';

// Every public race of the past 12 months and later is prerendered (in Dutch), so crawlers get
// its details in the HTML. 'auto' keeps the route in the app as well: a race added after the
// build is served by 200.html and loads in the browser. See src/routes/+layout.ts.
export const prerender = 'auto';
export const ssr = true;

export async function entries(): Promise<{ id: string }[]> {
  return (await racesOfTheBuild()).map(({ id }) => ({ id }));
}

/**
 * The race, read while building, and again when the browser starts on the prerendered page
 * (SvelteKit's `fetch` then answers from the response stored in the HTML, without a request).
 * Otherwise `null` at once: SvelteKit renders the page only once `load` is done, so the page
 * reads the race itself and shows a placeholder meanwhile (EventDetailPage).
 */
export async function load({ params, url, fetch }: LoadEvent<{ id: string }>): Promise<{ built: BuiltRace | null }> {
  if (!building && !startsOnPrerenderedPage(url)) return { built: null };
  const response = await fetch(`/events/${params.id}/race.json`);
  if (response.ok) return { built: (await response.json()) as BuiltRace };
  // No HTML for a race the build does not have (prerender.handleHttpError in vite.config.ts only
  // warns for /events/ addresses): the address gets 200.html, and the app looks the race up.
  if (building) error(404, `Race ${params.id} is not in the build`);
  console.warn(`[race] Could not read race ${params.id} from the page (${response.status}); loading it in the browser.`);
  return { built: null };
}
