import type { EventType, ParsedEvent } from '@types';
import { normalizeEventTitle } from '@shared/utils';

/** The types an import for this team may use: its own plus the public ones. Without a team, only public ones. */
export function eventTypesForTeam(eventTypes: EventType[], teamId: string): EventType[] {
  if (!teamId) return eventTypes.filter((et) => !et.team_id);
  return eventTypes.filter((et) => et.team_id === teamId || et.team_id === null);
}

/** The types in the order a file's text is matched against them: the team's own first, so a team type wins over a public type with the same name. */
export function matchOrder(eventTypes: EventType[], teamId: string): EventType[] {
  return [...eventTypes.filter((et) => teamId && et.team_id === teamId), ...eventTypes.filter((et) => et.team_id !== teamId || !teamId)];
}

/** Finds the type a file's free text means: by full name, then by containment, then by a shared word. */
export function matchEventType(rawType: string, eventTypes: EventType[]): string | undefined {
  const trimmed = rawType.toLowerCase().trim();
  if (!trimmed) return undefined;

  const exact = eventTypes.find((et) => et.name.toLowerCase() === trimmed);
  if (exact) return exact.id;

  const partial = eventTypes.find((et) => {
    const etName = et.name.toLowerCase();
    return trimmed.includes(etName) || etName.includes(trimmed);
  });
  if (partial) return partial.id;

  const words = trimmed.split(/\s+/).filter((w) => w.length >= 3);
  const wordMatch = eventTypes.find((et) => {
    const etWords = et.name.toLowerCase().split(/\s+/);
    return words.some((w) => etWords.some((ew) => ew.includes(w) || w.includes(ew)));
  });
  return wordMatch?.id;
}

/**
 * Gives every event an available type id. An event whose file text matches no type stays unset, so the
 * review asks what to do with it; an event without any type text takes the first type. Changes the events in place.
 */
export function assignDefaultEventTypes(events: ParsedEvent[], available: EventType[]): void {
  for (const event of events) {
    const text = event.event_type?.trim();
    const matched = text ? matchEventType(text, available) : undefined;
    if (matched) event.event_type_id = matched;
    if (event.event_type_id && available.some((et) => et.id === event.event_type_id)) continue;
    event.event_type_id = text ? '' : (available[0]?.id ?? '');
  }
}

const isTrainingType = (eventType: EventType | undefined): boolean => {
  const typeName = eventType?.name.toLowerCase() ?? '';
  return typeName.includes('training') || typeName.includes('coaching');
};

/** Titles trainings and coaching sessions after their type and location. Changes the events in place. */
export function applyTrainingTitles(events: ParsedEvent[], eventTypes: EventType[]): void {
  for (const event of events) {
    const eventType = eventTypes.find((et) => et.id === event.event_type_id);
    if (!eventType || !isTrainingType(eventType)) continue;

    const locText = event.location?.trim();
    if (!locText) {
      if (!event.title?.trim()) event.title = eventType.name;
      continue;
    }

    const title = event.title?.trim() ?? '';
    const alreadyCombined =
      title.toLowerCase().includes(locText.toLowerCase()) || locText.toLowerCase().includes(title.toLowerCase());
    if (!title || !alreadyCombined) event.title = `${eventType.name} - ${locText}`;
  }
}

/**
 * Puts race titles in the house style (see normalizeEventTitle). Trainings and coaching keep
 * the title applyTrainingTitles gave them, and a title the normalizer rejects (a placeholder
 * such as "Reservedatum TC") stays as it is, so the user can dismiss it in the review.
 * Changes the events in place.
 */
export function applyNormalizedTitles(events: ParsedEvent[], eventTypes: EventType[]): void {
  for (const event of events) {
    if (isTrainingType(eventTypes.find((et) => et.id === event.event_type_id))) continue;
    const title = normalizeEventTitle(event.title ?? '', event.location);
    if (title) event.title = title;
  }
}

export function eventTypeName(eventTypes: EventType[], eventTypeId: string | undefined): string {
  if (!eventTypeId) return 'Not set';
  return eventTypes.find((et) => et.id === eventTypeId)?.name ?? 'Unknown';
}
