import type { ParsedEvent, EventType } from '@types';
import { defaultTypeColor, MAX_EVENT_TYPE_NAME } from '@shared/utils';
import { matchEventType } from './event-types';

/** What to do with an event type from the file that matches no available type. */
export type TypeResolution =
  | { action: 'map'; typeId?: string }
  | { action: 'create'; name: string; short_code: string; color_code: string };

export type NewTypeField = 'name' | 'short_code' | 'color_code';

const NEW_PREFIX = 'new:';

/** The id events carry while their type is still to be created at import. */
export function newTypeId(text: string): string {
  return NEW_PREFIX + text.trim().toLowerCase();
}

export function isNewTypeId(id: string | undefined): boolean {
  return !!id && id.startsWith(NEW_PREFIX);
}

const same = (a: string | undefined, b: string) => (a ?? '').trim().toLowerCase() === b.trim().toLowerCase();

/** The type texts in the file that match no available type, once each, ignoring case. */
export function findUnknownTypes(events: ParsedEvent[], available: EventType[]): string[] {
  const seen = new Set<string>();
  const unknown: string[] = [];
  for (const event of events) {
    const text = event.event_type?.trim();
    if (!text || seen.has(text.toLowerCase())) continue;
    seen.add(text.toLowerCase());
    if (!matchEventType(text, available)) unknown.push(text);
  }
  return unknown;
}

/** The unknown type texts that still need their choice: some event with that text has no real type yet. */
export function typesInUse(unknown: ReadonlySet<string>, events: ParsedEvent[]): string[] {
  return [...unknown].filter((text) =>
    events.some((e) => same(e.event_type, text) && (!e.event_type_id || isNewTypeId(e.event_type_id))),
  );
}

/** Gives every event with this type text, that has no real type yet, the id. Changes the events in place. */
export function assignTypeId(events: ParsedEvent[], text: string, typeId: string): void {
  for (const event of events) {
    if (same(event.event_type, text) && (!event.event_type_id || isNewTypeId(event.event_type_id))) {
      event.event_type_id = typeId;
    }
  }
}

export function defaultNewType(text: string): TypeResolution {
  const name = text.trim();
  return { action: 'create', name, short_code: name.slice(0, 3).toUpperCase(), color_code: defaultTypeColor() };
}

/** "Map to existing" was chosen but no type picked yet. */
export function isTypePending(resolution: TypeResolution | undefined): boolean {
  return !resolution || (resolution.action === 'map' && !resolution.typeId);
}

/** The fields of a type to create, or the reason it cannot be created. */
/**
 * The reason a type cannot be created in this scope, or ''. Only types of the same scope count as taken:
 * a team may reuse the name of a public type.
 */
export function validateNewType(resolution: TypeResolution, available: EventType[], teamId = ''): string {
  if (resolution.action !== 'create') return '';
  if (!resolution.name.trim()) return 'Enter a name';
  if (resolution.name.trim().length > MAX_EVENT_TYPE_NAME) return `The name can have at most ${MAX_EVENT_TYPE_NAME} characters`;
  const code = resolution.short_code.trim();
  if (!code || code.length > 4) return 'The short code needs 1 to 4 characters';
  if (!resolution.color_code) return 'Pick a color';
  const scope = teamId || null;
  const taken = available.some((t) => (t.team_id ?? null) === scope && t.name.trim().toLowerCase() === resolution.name.trim().toLowerCase());
  return taken ? 'A type with this name already exists' : '';
}
