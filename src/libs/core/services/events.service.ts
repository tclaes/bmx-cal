import { supabase } from '@data';
import { EventTypeNameTakenError } from './event-type-error';
import type { Event, EventWithDetails, CreateEventInput, EventType, Location } from '@types';

export interface EventTypeInput {
  name: string;
  color_code: string;
  short_code: string;
  team_id: string | null;
}

function toRow(input: EventTypeInput) {
  return {
    name: input.name.trim(),
    color_code: input.color_code,
    short_code: input.short_code.trim(),
    team_id: input.team_id,
  };
}

function mapTypeError(error: { code?: string }): unknown {
  return error.code === '23505' ? new EventTypeNameTakenError() : error;
}

const EVENT_SELECT = `
  *,
  event_type:event_types!events_event_type_id_fkey(*),
  location_details:locations(*)
`;

export class EventsService {
  static async getUpcomingEvents(): Promise<EventWithDetails[]> {
    return EventsService.getEventsFrom(new Date().toISOString().split('T')[0]);
  }

  /** Events dated `startDate` (YYYY-MM-DD) or later. `signal`: see getAllEvents(). */
  static async getEventsFrom(startDate: string, signal?: AbortSignal): Promise<EventWithDetails[]> {
    let query = supabase
      .from('events')
      .select(EVENT_SELECT)
      .gte('date', startDate)
      .order('date', { ascending: true });
    if (signal) query = query.abortSignal(signal);
    const { data, error } = await query;
    if (error) throw error;
    return data as EventWithDetails[];
  }

  /** `signal` lets the build give up on an unreachable database (src/routes/[[lang=lang]]/+page.server.ts). */
  static async getAllEvents(signal?: AbortSignal): Promise<EventWithDetails[]> {
    let query = supabase
      .from('events')
      .select(EVENT_SELECT)
      .order('date', { ascending: true });
    if (signal) query = query.abortSignal(signal);
    const { data, error } = await query;
    if (error) throw error;
    return data as EventWithDetails[];
  }

  static async getEventsByDateRange(startDate: string, endDate: string): Promise<EventWithDetails[]> {
    const { data, error } = await supabase
      .from('events')
      .select(EVENT_SELECT)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true });
    if (error) throw error;
    return data as EventWithDetails[];
  }

  static async getEventById(id: string): Promise<EventWithDetails | null> {
    const { data, error } = await supabase
      .from('events')
      .select(EVENT_SELECT)
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return data as EventWithDetails | null;
  }

  static async createEvent(event: CreateEventInput): Promise<Event> {
    const { data, error } = await supabase
      .from('events')
      .insert({ ...event, updated_at: new Date().toISOString() })
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  static async createBulkEvents(events: CreateEventInput[]): Promise<Event[]> {
    const { data, error } = await supabase
      .from('events')
      .insert(events.map(event => ({ ...event, updated_at: new Date().toISOString() })))
      .select();
    if (error) throw error;
    return data;
  }

  static async updateEvent(id: string, updates: Partial<CreateEventInput>): Promise<Event> {
    const { data, error } = await supabase
      .from('events')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  static async deleteEvent(id: string): Promise<void> {
    const { error } = await supabase
      .from('events')
      .delete()
      .eq('id', id);
    if (error) throw error;
  }

  /** `signal`: see getAllEvents(). */
  static async getEventTypes(signal?: AbortSignal): Promise<EventType[]> {
    let query = supabase
      .from('event_types')
      .select('*')
      .order('name', { ascending: true });
    if (signal) query = query.abortSignal(signal);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  }

  static async getTeamEventTypes(teamId: string): Promise<EventType[]> {
    const { data, error } = await supabase
      .from('event_types')
      .select('*')
      .eq('team_id', teamId)
      .order('name', { ascending: true });
    if (error) throw error;
    return data;
  }

  /** Adds an event type. Throws `EventTypeNameTakenError` when the name is already used in the same scope. */
  static async createEventType(input: EventTypeInput): Promise<EventType> {
    const { data, error } = await supabase
      .from('event_types')
      .insert(toRow(input))
      .select('*')
      .single();
    if (error) throw mapTypeError(error);
    return data;
  }

  /**
   * Changes the name, color and short code of an event type. Changing the color or short code of a
   * built-in type switches it from its design-token look to the stored color.
   */
  static async updateEventType(previous: EventType, input: Omit<EventTypeInput, 'team_id'>): Promise<EventType> {
    const color = input.color_code;
    const code = input.short_code.trim().toUpperCase();
    const customColor =
      previous.custom_color ||
      color.toLowerCase() !== previous.color_code.toLowerCase() ||
      code !== previous.short_code.toUpperCase();
    const { data, error } = await supabase
      .from('event_types')
      .update({ name: input.name.trim(), color_code: color, short_code: code, custom_color: customColor })
      .eq('id', previous.id)
      .select('*')
      .single();
    if (error) throw mapTypeError(error);
    return data;
  }

  static async getLocations(): Promise<Location[]> {
    const { data, error } = await supabase
      .from('locations')
      .select('*')
      .order('name', { ascending: true });
    if (error) throw error;
    return data;
  }

  static async createLocation(location: { name: string; city?: string; address?: string; country?: string; maps_url?: string }): Promise<Location> {
    const { data, error } = await supabase
      .from('locations')
      .insert({ ...location, updated_at: new Date().toISOString() })
      .select()
      .single();
    if (error) throw error;
    return data;
  }
}
