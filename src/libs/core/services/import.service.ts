import { supabase } from '@data';
import type { ImportLog, ImportResult, CreateEventInput, ParsedEvent, ExistingEventLite } from '@types';
import { EventsService } from './events.service';

type ImportError = { row: number; error: string };
type PreparedEvent =
  | { row: number; data: CreateEventInput; updateId?: string }
  | { row: number; error: string };
type SaveResult = { created: number; updated: number; errors: ImportError[] };

const errorMessage = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);
const isPrepared = (p: PreparedEvent): p is Extract<PreparedEvent, { data: CreateEventInput }> => 'data' in p;

export class ImportService {
  static async importEvents(
    events: ParsedEvent[],
    filename: string,
    userId: string,
    teamId?: string
  ): Promise<ImportResult> {
    const [eventTypes, locations] = await Promise.all([
      EventsService.getEventTypes(),
      EventsService.getLocations(),
    ]);

    const eventTypeMap = new Map(eventTypes.map(et => [et.name.toLowerCase(), et.id]));
    const locationMap = new Map(locations.map(loc => [loc.name.toLowerCase().trim(), loc.id]));

    const prepared = events.map((event, index): PreparedEvent => {
      const row = index + 1;
      try {
        const data = this.#validateEvent(event, eventTypeMap, locationMap, teamId);
        const updateId = event.match?.decision === 'update' ? event.match.matchId : undefined;
        return { row, data, updateId };
      } catch (error) {
        return { row, error: errorMessage(error, 'Unknown error') };
      }
    });

    const valid = prepared.filter(isPrepared);
    const toCreate = valid.filter(p => !p.updateId).map(p => p.data);
    const toUpdate = valid.flatMap(p => (p.updateId ? [{ id: p.updateId, row: p.row, data: p.data }] : []));
    const validationErrors = prepared.flatMap((p): ImportError[] => ('error' in p ? [{ row: p.row, error: p.error }] : []));

    const saved: SaveResult = toCreate.length > 0 || toUpdate.length > 0
      ? await this.#saveEvents(toCreate, toUpdate).catch((error): SaveResult => ({
        created: 0,
        updated: 0,
        errors: [{ row: 0, error: errorMessage(error, 'Failed to save events') }],
      }))
      : { created: 0, updated: 0, errors: [] };

    const errors = [...validationErrors, ...saved.errors];
    const imported = saved.created + saved.updated;
    await this.#logImport(filename, userId, imported, errors);

    return {
      success: errors.length === 0,
      imported,
      added: saved.created,
      updated: saved.updated,
      errors,
    };
  }

  /**
   * Existing events an import can match against: the team's own events, or the public ones
   * (no team) when none is given. Other teams' events never count.
   */
  static async getExistingEvents(teamId?: string): Promise<ExistingEventLite[]> {
    let query = supabase.from('events').select('id, title, date, end_date, location, location_id');
    query = teamId ? query.eq('team_id', teamId) : query.is('team_id', null);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as ExistingEventLite[];
  }

  /** Creates new events, and updates only the events the user explicitly chose to update. */
  static async #saveEvents(
    toCreate: CreateEventInput[],
    toUpdate: Array<{ id: string; row: number; data: CreateEventInput }>
  ): Promise<SaveResult> {
    let created = 0;
    if (toCreate.length > 0) {
      const { data, error } = await supabase
        .from('events')
        .insert(toCreate)
        .select();
      if (error) throw error;
      created = data?.length || 0;
    }

    const results = await Promise.all(toUpdate.map(async ({ id, row, data }) => {
      // Status and team stay as they are: the import only refreshes what the file says.
      const { status: _status, team_id: _team, ...changes } = data;
      const { error } = await supabase.from('events').update(changes).eq('id', id);
      return { row, error: error?.message };
    }));

    return {
      created,
      updated: results.filter(r => !r.error).length,
      errors: results.flatMap((r): ImportError[] => (r.error ? [{ row: r.row, error: r.error }] : [])),
    };
  }

  static #validateEvent(
    event: ParsedEvent,
    eventTypeMap: Map<string, string>,
    locationMap: Map<string, string>,
    teamId?: string
  ): CreateEventInput {
    if (!event.title?.trim()) throw new Error('Title is required');
    if (!event.date) throw new Error('Date is required');

    const datePattern = /^\d{4}-\d{2}-\d{2}$/;
    if (!datePattern.test(event.date)) {
      throw new Error('Date must be in YYYY-MM-DD format');
    }

    let eventTypeId: string | undefined;
    if (event.event_type_id) {
      eventTypeId = event.event_type_id;
    } else if (event.event_type) {
      const eventTypeLower = event.event_type.toLowerCase().trim();
      eventTypeId = eventTypeMap.get(eventTypeLower);

      if (!eventTypeId) {
        for (const [etName, etId] of eventTypeMap.entries()) {
          if (eventTypeLower.includes(etName) || etName.includes(eventTypeLower)) {
            eventTypeId = etId;
            break;
          }
        }
      }

      if (!eventTypeId) {
        const words = eventTypeLower.split(/\s+/).filter(w => w.length >= 3);
        for (const [etName, etId] of eventTypeMap.entries()) {
          const etWords = etName.split(/\s+/);
          if (words.some(w => etWords.some(ew => ew.includes(w) || w.includes(ew)))) {
            eventTypeId = etId;
            break;
          }
        }
      }
    }

    let locationId: string | undefined;
    const locationText = event.location?.trim() || 'TBD';

    if (event.location_id) {
      locationId = event.location_id;
    } else {
      const locationLower = locationText.toLowerCase();
      locationId = locationMap.get(locationLower);

      if (!locationId) {
        for (const [locName, locId] of locationMap.entries()) {
          if (locationLower.includes(locName) || locName.includes(locationLower)) {
            locationId = locId;
            break;
          }
        }
      }
    }

    return {
      title: event.title.trim(),
      description: event.description?.trim() || '',
      date: event.date,
      end_date: event.end_date || undefined,
      start_time: event.start_time || null,
      end_time: event.end_time || null,
      location: locationText,
      location_id: locationId,
      event_type_id: eventTypeId,
      team_id: teamId || undefined,
      status: 'upcoming',
    };
  }

  static async #logImport(
    filename: string,
    userId: string,
    eventsCount: number,
    errors: ImportError[]
  ): Promise<void> {
    const status = errors.length === 0 ? 'success' : eventsCount > 0 ? 'partial' : 'failed';

    await supabase.from('import_logs').insert({
      filename,
      imported_by: userId,
      events_count: eventsCount,
      status,
      error_log: errors,
    });
  }

  static async getImportHistory(): Promise<ImportLog[]> {
    const { data, error } = await supabase
      .from('import_logs')
      .select('*')
      .order('imported_at', { ascending: false })
      .limit(50);
    if (error) throw error;
    return data;
  }
}
