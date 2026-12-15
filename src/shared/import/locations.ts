import { matchesLocationName } from '@core/services';
import type { Location, ParsedEvent } from '@types';

export type ResolutionAction = 'match' | 'create' | 'skip';

/** The fields of a new location that the user fills in. */
export type NewLocationField = 'newName' | 'city' | 'address' | 'country';

/** What to do with a location from the file that is not in the database. */
export interface LocationResolution {
  action: ResolutionAction;
  locationId?: string;
  newName?: string;
  city?: string;
  address?: string;
  country?: string;
  mapsUrl?: string;
  mapsConfirmed?: boolean;
}

/** The location texts in the file that match no known location. */
export function findUnknownLocations(events: ParsedEvent[], locations: Location[]): string[] {
  const seen = new Set<string>();
  const unknown: string[] = [];

  for (const event of events) {
    const text = event.location?.trim();
    if (!text || seen.has(text.toLowerCase())) continue;
    seen.add(text.toLowerCase());

    if (locations.some((loc) => matchesLocationName(text, loc.name))) continue;
    unknown.push(text);
  }

  return unknown;
}

export function buildMapsUrl(locationText: string, resolution?: LocationResolution): string {
  const parts = [
    resolution?.newName?.trim() || locationText,
    resolution?.address?.trim(),
    resolution?.city?.trim(),
    resolution?.country?.trim(),
  ].filter(Boolean);
  const query = `BMX parcour near ${parts.join(', ')}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function resolutionSummary(
  locationText: string,
  resolution: LocationResolution | undefined,
  locations: Location[],
): string {
  if (!resolution) return 'Skipped';
  if (resolution.action === 'skip') return 'Skipped (no link)';
  if (resolution.action === 'create') return `New: ${resolution.newName?.trim() || locationText}`;
  const match = locations.find((loc) => loc.id === resolution.locationId);
  return match ? `Matched: ${match.name}` : 'Matched';
}

/** "Match existing" was chosen but no location picked yet. */
export function isMatchPending(resolution: LocationResolution | undefined): boolean {
  return resolution?.action === 'match' && !resolution.locationId;
}

/** The unknown locations an event still uses: a dismissed event's location needs no decision. */
export function locationsInUse(unknown: ReadonlySet<string>, events: ParsedEvent[]): string[] {
  const used = new Set(events.map((e) => e.location?.trim().toLowerCase()));
  return [...unknown].filter((text) => used.has(text.toLowerCase()));
}

/** The spelling under which this location text is listed as unknown: case makes no other location. */
export function listedLocation(unknown: ReadonlySet<string>, text: string | undefined): string | undefined {
  const wanted = text?.trim().toLowerCase();
  return [...unknown].find((listed) => listed.toLowerCase() === wanted);
}

/** An event is complete when it has a type, and neither a duplicate nor its location is waiting for a choice. */
export function isEventComplete(
  event: ParsedEvent | undefined,
  unknown: ReadonlySet<string>,
  resolutions: Record<string, LocationResolution>,
): boolean {
  if (!event?.event_type_id) return false;
  if (event.match && !event.match.decision) return false;
  const text = listedLocation(unknown, event.location);
  if (!text) return true;
  return !isMatchPending(resolutions[text]);
}

function eventsAt(events: ParsedEvent[], locationText: string): ParsedEvent[] {
  return events.filter((event) => event.location?.trim().toLowerCase() === locationText.toLowerCase());
}

/** Links every event with this location text, ignoring case, to the location. Changes the events in place. */
export function assignLocationId(events: ParsedEvent[], locationText: string, locationId: string): void {
  for (const event of eventsAt(events, locationText)) {
    event.location_id = locationId;
    delete event.location_skipped;
  }
}

/** Keeps those events unlinked, also after an earlier import attempt had linked them. Changes them in place. */
export function skipLocation(events: ParsedEvent[], locationText: string): void {
  for (const event of eventsAt(events, locationText)) {
    delete event.location_id;
    event.location_skipped = true;
  }
}
