import type { EventType, EventWithDetails } from '../../src/types';

let seq = 0;
const nextId = (prefix: string) => `${prefix}-${++seq}`;

export function futureDate(daysAhead: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysAhead);
  return d.toISOString().split('T')[0];
}

// The six built-in types keep their token look and short code, as in the database.
const BUILT_IN_CODES: Record<string, string> = {
  'Cycling Vlaanderen': 'CV',
  'Belgian Cycling': 'TC',
  'Wallonie Cycling': 'CW',
  '3 Nations Cup': '3NC',
  'European Cup': 'EC',
  'World Cup': 'WC',
};

function builtIn(name: string): { short_code: string; custom_color: boolean } {
  const code = BUILT_IN_CODES[name];
  return code ? { short_code: code, custom_color: false } : { short_code: name.slice(0, 3).toUpperCase(), custom_color: true };
}

export function makeEventType(overrides: Partial<EventType> = {}): EventType {
  return {
    id: nextId('type'),
    name: 'Race',
    color_code: '#d33',
    ...builtIn(overrides.name ?? 'Race'),
    team_id: null,
    created_at: '2025-01-01T00:00:00Z',
    ...overrides,
  };
}

export function makeEvent(overrides: Partial<EventWithDetails> = {}): EventWithDetails {
  return {
    id: nextId('event'),
    title: 'Test Race',
    description: '',
    date: futureDate(7),
    end_date: null,
    start_time: null,
    end_time: null,
    location: 'Genk',
    location_id: null,
    event_type_id: null,
    related_event_type_id: null,
    status: 'upcoming',
    registration_url: null,
    registration_opens: null,
    registration_deadline: null,
    registration_status: null,
    livestream_url: null,
    team_id: null,
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-01T00:00:00Z',
    event_type: null,
    location_details: null,
    ...overrides,
  };
}
