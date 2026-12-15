import { toUserMessage } from '@shared/utils';
import { EventsService } from '@core/services';
import type { Location, ParsedEvent } from '@types';
import { assignLocationId, skipLocation, type LocationResolution } from './locations';

/**
 * Carries out the choices for these unknown locations before the import: creates the new ones and
 * links the events, in place, to the new or matched location, or marks them as skipped. The choices are those at the start.
 * `events` is read again after every creation: the review stays usable meanwhile and may replace the list.
 */
export async function resolveLocations(
  events: () => ParsedEvent[],
  texts: string[],
  resolutions: Record<string, LocationResolution>,
  oncreated: (location: Location, text: string) => void,
): Promise<void> {
  try {
    const choices = texts.map((text) => [text, resolutions[text]] as const);
    for (const [text, resolution] of choices) {
      if (resolution.action === 'match' && resolution.locationId) assignLocationId(events(), text, resolution.locationId);
      if (resolution.action === 'skip') skipLocation(events(), text);
      if (resolution.action !== 'create') continue;

      const location = await EventsService.createLocation({
        name: resolution.newName?.trim() || text,
        city: resolution.city?.trim() || undefined,
        address: resolution.address?.trim() || undefined,
        country: resolution.country?.trim() || undefined,
        maps_url: resolution.mapsUrl || undefined,
      });
      assignLocationId(events(), text, location.id);
      oncreated(location, text);
    }
  } catch (err) {
    throw new Error(toUserMessage(err, 'Failed to create location'));
  }
}
