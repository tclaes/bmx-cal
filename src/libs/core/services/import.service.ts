import { supabase } from '@data';
import type { ImportLog, ImportResult, CreateEventInput, ParsedEvent, ExistingEventLite } from '@types';
import { EventsService } from './events.service';

export class ImportService {
  static async importEvents(
    events: ParsedEvent[],
    filename: string,
    userId: string,
    teamId?: string
  ): Promise<ImportResult> {
    const errors: Array<{ row: number; error: string }> = [];
    const toCreate: CreateEventInput[] = [];
    const toUpdate: Array<{ id: string; row: number; data: CreateEventInput }> = [];

    const [eventTypes, locations] = await Promise.all([
      EventsService.getEventTypes(),
      EventsService.getLocations(),
    ]);

    const eventTypeMap = new Map(eventTypes.map(et => [et.name.toLowerCase(), et.id]));
    const locationMap = new Map(locations.map(loc => [loc.name.toLowerCase().trim(), loc.id]));

    events.forEach((event, index) => {
      try {
        const data = this.validateEvent(event, eventTypeMap, locationMap, teamId);
        if (event.match?.decision === 'update' && event.match.matchId) {
          toUpdate.push({ id: event.match.matchId, row: index + 1, data });
        } else {
          toCreate.push(data);
        }
      } catch (error) {
        errors.push({
          row: index + 1,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    });

    let added = 0;
    let updated = 0;
    if (toCreate.length > 0 || toUpdate.length > 0) {
      try {
        const result = await this.saveEvents(toCreate, toUpdate);
        added = result.created;
        updated = result.updated;
        errors.push(...result.errors);
      } catch (error) {
        errors.push({
          row: 0,
          error: error instanceof Error ? error.message : 'Failed to save events',
        });
      }
    }

    const imported = added + updated;
    await this.logImport(filename, userId, imported, errors);

    return {
      success: errors.length === 0,
      imported,
      added,
      updated,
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
  private static async saveEvents(
    toCreate: CreateEventInput[],
    toUpdate: Array<{ id: string; row: number; data: CreateEventInput }>
  ): Promise<{ created: number; updated: number; errors: Array<{ row: number; error: string }> }> {
    const errors: Array<{ row: number; error: string }> = [];
    let created = 0;
    let updated = 0;

    if (toCreate.length > 0) {
      const { data, error } = await supabase
        .from('events')
        .insert(toCreate)
        .select();
      if (error) throw error;
      created = data?.length || 0;
    }

    for (const { id, row, data } of toUpdate) {
      // Status and team stay as they are: the import only refreshes what the file says.
      const { status: _status, team_id: _team, ...changes } = data;
      const { error } = await supabase.from('events').update(changes).eq('id', id);
      if (error) errors.push({ row, error: error.message });
      else updated++;
    }

    return { created, updated, errors };
  }

  private static validateEvent(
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

  private static async logImport(
    filename: string,
    userId: string,
    eventsCount: number,
    errors: Array<{ row: number; error: string }>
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
