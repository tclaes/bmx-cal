import { describe, it, expect } from 'vitest';
import {
  applyNormalizedTitles,
  applyTrainingTitles,
  assignDefaultEventTypes,
  eventTypeName,
  eventTypesForTeam,
  matchEventType,
} from '@shared/import/event-types';
import type { EventType, ParsedEvent } from '@types';

const type = (id: string, name: string, team_id: string | null = null): EventType => ({
  id,
  name,
  team_id,
  color_code: '',
  short_code: '',
  custom_color: true,
  created_at: '',
});

const cup = type('cv', 'Cup Vlaanderen');
const training = type('tr', 'Training');
const teamCoaching = type('co', 'Coaching', 't1');
const otherTeam = type('ot', 'Club Night', 't2');
const all = [cup, training, teamCoaching, otherTeam];

const event = (overrides: Partial<ParsedEvent> = {}): ParsedEvent => ({ title: '', date: '2090-01-01', ...overrides });

describe('eventTypesForTeam', () => {
  it('offers only public types without a team', () => {
    expect(eventTypesForTeam(all, '')).toEqual([cup, training]);
  });

  it("offers the team's types and the public ones", () => {
    expect(eventTypesForTeam(all, 't1')).toEqual([cup, training, teamCoaching]);
  });
});

describe('matchEventType', () => {
  it('matches a name, ignoring case and spaces', () => {
    expect(matchEventType('  cup VLAANDEREN ', all)).toBe('cv');
  });

  it('matches when either text contains the other', () => {
    expect(matchEventType('Training avond', all)).toBe('tr');
    expect(matchEventType('Vlaanderen', all)).toBe('cv');
  });

  it('matches on a shared word of at least three letters', () => {
    expect(matchEventType('finale cup', all)).toBe('cv');
  });

  it('ignores a shared word of two letters', () => {
    expect(matchEventType('xx go', [type('go', 'Go Team')])).toBeUndefined();
  });

  it('returns nothing for empty or unrelated text', () => {
    expect(matchEventType('   ', all)).toBeUndefined();
    expect(matchEventType('xx', all)).toBeUndefined();
  });
});

describe('assignDefaultEventTypes', () => {
  it('uses the matched type, else keeps an available id, leaves unmatched text unset, else takes the first', () => {
    const events = [
      event({ event_type: 'Training' }),
      event({ event_type_id: 'tr' }),
      event({ event_type: 'zz' }),
      event({ event_type_id: 'ot' }),
    ];
    assignDefaultEventTypes(events, [cup, training]);
    expect(events.map((e) => e.event_type_id)).toEqual(['tr', 'tr', '', 'cv']);
  });

  it('leaves the type empty when none is available', () => {
    const events = [event()];
    assignDefaultEventTypes(events, []);
    expect(events[0].event_type_id).toBe('');
  });
});

describe('applyTrainingTitles', () => {
  const titled = (overrides: Partial<ParsedEvent>) => {
    const events = [event({ event_type_id: 'tr', ...overrides })];
    applyTrainingTitles(events, all);
    return events[0].title;
  };

  it('names a training after its type and location', () => {
    expect(titled({ location: 'Genk' })).toBe('Training - Genk');
    expect(titled({ location: 'Genk', title: 'Evening' })).toBe('Training - Genk');
  });

  it('treats coaching like training', () => {
    expect(titled({ event_type_id: 'co', location: 'Genk' })).toBe('Coaching - Genk');
  });

  it('keeps a title that already names the location', () => {
    expect(titled({ location: 'Genk', title: 'Genk evening' })).toBe('Genk evening');
  });

  it('falls back to the type name without a location, and keeps an existing title', () => {
    expect(titled({})).toBe('Training');
    expect(titled({ title: 'Evening' })).toBe('Evening');
  });

  it('leaves other types alone', () => {
    expect(titled({ event_type_id: 'cv', location: 'Genk' })).toBe('');
  });
});

describe('eventTypeName', () => {
  it('names the type, or says why it cannot', () => {
    expect(eventTypeName(all, 'cv')).toBe('Cup Vlaanderen');
    expect(eventTypeName(all, undefined)).toBe('Not set');
    expect(eventTypeName(all, 'gone')).toBe('Unknown');
  });
});

describe('applyNormalizedTitles', () => {
  const normalized = (overrides: Partial<ParsedEvent>) => {
    const events = [event(overrides)];
    applyNormalizedTitles(events, all);
    return events[0].title;
  };

  it('puts a race title in the house style, using its location', () => {
    expect(normalized({ event_type_id: 'cv', title: 'EC 1/2 Verona (ITA)', location: 'Verona (ITA)' })).toBe(
      'European Cup Round 1/2 Verona IT',
    );
    expect(normalized({ event_type_id: 'cv', title: 'TC 2 PEER', location: 'Peer' })).toBe('TC Peer');
  });

  it('leaves trainings and coaching alone', () => {
    expect(normalized({ event_type_id: 'tr', title: 'Training - Genk', location: 'Genk' })).toBe('Training - Genk');
    expect(normalized({ event_type_id: 'co', title: 'TC 2 PEER', location: 'Peer' })).toBe('TC 2 PEER');
  });

  it('keeps a placeholder title as it is, for the review to dismiss', () => {
    expect(normalized({ event_type_id: 'cv', title: 'Reservedatum TC', location: 'TBD' })).toBe('Reservedatum TC');
  });
});
