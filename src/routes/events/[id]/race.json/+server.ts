import { error, json, type RequestEvent } from '@sveltejs/kit';
import { relatedRaces, type BuiltRace } from '@features/calendar/related-races';
import { racesOfTheBuild } from '../../../build-races';

// The data of a prerendered race page. Only the build calls it, through the page's `load`, so the
// answer is stored in the page's HTML. All race pages share one database read this way.
export const prerender = 'auto';

export async function GET({ params }: RequestEvent<{ id: string }>): Promise<Response> {
  const races = await racesOfTheBuild();
  const race = races.find(({ id }) => id === params.id);
  if (!race) error(404, `Race ${params.id} is not in the build`);
  const { atTrack, ofType } = relatedRaces(race, races);
  return json({ race, upcoming: [...atTrack, ...ofType] } satisfies BuiltRace);
}
