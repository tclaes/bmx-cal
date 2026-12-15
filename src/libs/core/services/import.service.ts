import { supabase } from '@data';
import type { ImportLog, ImportResult, CreateEventInput, ParsedEvent, ExistingEventLite } from '@types';
import { EventsService } from './events.service';
import { matchesLocationName } from './location-match';

type ImportError = { row: number; error: string };
type PreparedEvent =
  | { row: number; data: CreateEventInput; updateId?: string; changes?: Partial<CreateEventInput> }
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
        return { row, data, updateId, changes: updateId ? this.#updateChanges(data, event, updateId) : undefined };
      } catch (error) {
        return { row, error: errorMessage(error, 'Unknown error') };
      }
    });

    const valid = prepared.filter(isPrepared);
    const toCreate = valid.filter(p => !p.updateId).map(p => p.data);
    const updates = valid.flatMap(p => (p.updateId && p.changes ? [{ id: p.updateId, row: p.row, changes: p.changes }] : []));
    // Two rows must not write to the same event: the first wins, the others are reported.
    const toUpdate = updates.filter((u, i) => updates.findIndex(other => other.id === u.id) === i);
    const duplicateTargets = updates
      .filter(u => !toUpdate.includes(u))
      .map((u): ImportError => ({ row: u.row, error: 'Another row already updates this event' }));
    const validationErrors = [
      ...prepared.flatMap((p): ImportError[] => ('error' in p ? [{ row: p.row, error: p.error }] : [])),
      ...duplicateTargets,
    ];

    const saved: SaveResult = toCreate.length > 0 || toUpdate.length > 0
      ? await this.#saveEvents(toCreate, toUpdate, teamId).catch((error): SaveResult => ({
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

  /**
   * What an update may change: the fields the file actually provides. Empty values, and the 'TBD'
   * location placeholder, would blank data the existing event already has. Status and team stay.
   */
  static #updateChanges(data: CreateEventInput, event: ParsedEvent, updateId: string): Partial<CreateEventInput> {
    const { status: _status, team_id: _team, ...rest } = data;
    const hasLocation = Boolean(event.location?.trim());
    const changes = Object.fromEntries(
      Object.entries(rest).filter(([key, value]) => {
        if (value === undefined || value === null || value === '') return false;
        return hasLocation || (key !== 'location' && key !== 'location_id');
      })
    ) as Partial<CreateEventInput>;
    // A new location without a known location record must not stay linked to the old one.
    if (hasLocation && !changes.location_id) changes.location_id = null;
    // A kept end date that now lies before the new start date would be rejected by the database,
    // so it is cleared when the file gives no end date of its own.
    const stored = event.match?.candidates.find(c => c.id === updateId);
    if (!changes.end_date && stored?.end_date && stored.end_date < data.date) changes.end_date = null;
    return changes;
  }

  /** Creates new events, and updates only the events the user explicitly chose to update. */
  static async #saveEvents(
    toCreate: CreateEventInput[],
    toUpdate: Array<{ id: string; row: number; changes: Partial<CreateEventInput> }>,
    teamId?: string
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

    const results = await Promise.all(toUpdate.map(async ({ id, row, changes }) => {
      // Same scope as the candidates were listed in: an id outside the import's team never updates.
      const base = supabase
        .from('events')
        .update({ ...changes, updated_at: new Date().toISOString() })
        .eq('id', id);
      const { data, error } = await (teamId ? base.eq('team_id', teamId) : base.is('team_id', null)).select('id');
      if (error) return { row, error: error.message };
      return data?.length ? { row, error: undefined } : { row, error: 'Event was not found or could not be updated' };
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
    } else if (!event.location_skipped) {
      const locationLower = locationText.toLowerCase();
      locationId = locationMap.get(locationLower);

      if (!locationId) {
        for (const [locName, locId] of locationMap.entries()) {
          if (matchesLocationName(locationLower, locName)) {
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
