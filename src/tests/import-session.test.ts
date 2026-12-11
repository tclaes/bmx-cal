import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ImportSession } from '@shared/import/import-session.svelte';
import { EventsService, ImportService } from '@core/services';
import { importStore } from '@core/stores';
import { parseFile } from '@shared/parsers/file-parser';
import type { EventType, Location, ParsedEvent, Team } from '@types';

const adminRef = vi.hoisted(() => ({ value: true }));

vi.mock('@core/services', async () => ({
  ...(await vi.importActual<object>('../libs/core/services/location-match')),
  EventsService: { getEventTypes: vi.fn(), getLocations: vi.fn(), createLocation: vi.fn(), createEventType: vi.fn() },
  ImportService: { importEvents: vi.fn(), getExistingEvents: vi.fn() },
  EventTypeNameTakenError: class extends Error {},
}));
vi.mock('@core/stores', async () => {
  const { readable } = await import('svelte/store');
  return {
    authStore: readable({ user: { id: 'u1' } }),
    isAdmin: { subscribe: (run: (v: boolean) => void) => { run(adminRef.value); return () => {}; } },
    importStore: { setUploading: vi.fn() },
  };
});
vi.mock('@shared/parsers/file-parser', () => ({ parseFile: vi.fn() }));

const race = { id: 'race', name: 'Race', team_id: null } as EventType;
const genk = { id: 'loc-genk', name: 'Genk' } as Location;
const file = new File([''], 'events.csv');
const parsed = (location: string): ParsedEvent => ({ title: 'Cup', date: '2090-01-01', location });

async function open(events: ParsedEvent[], fixedTeamId: string | null = null, teams: Team[] = []) {
  vi.mocked(parseFile).mockResolvedValue(events);
  const session = new ImportSession(() => ({ fixedTeamId, teams }), () => true);
  await session.selectFile(file);
  return session;
}

beforeEach(() => {
  vi.clearAllMocks();
  adminRef.value = true;
  vi.mocked(EventsService.getEventTypes).mockResolvedValue([race]);
  vi.mocked(EventsService.getLocations).mockResolvedValue([genk]);
  vi.mocked(EventsService.createLocation).mockResolvedValue({ id: 'loc-new', name: 'Dessel' } as Location);
  vi.mocked(ImportService.getExistingEvents).mockResolvedValue([]);
  vi.mocked(ImportService.importEvents).mockResolvedValue({ success: true, imported: 1, added: 1, updated: 0, errors: [] });
});

describe('ImportSession', () => {
  it('rejects a file without events', async () => {
    const session = await open([]);
    expect(session.error).toBe('No events found in the file.');
    expect(session.selectedFile).toBeNull();
    expect(session.parsing).toBe(false);
  });

  it('assigns types and marks unknown locations as skipped', async () => {
    const session = await open([parsed('Dessel'), parsed('Genk')]);
    expect(session.parsedEvents.map((e) => e.event_type_id)).toEqual(['race', 'race']);
    expect([...session.unknownLocations]).toEqual(['Dessel']);
    expect(session.currentLocationIsUnknown).toBe(true);
    expect(session.completedCount).toBe(2);
    expect(session.canProceedToConfirm).toBe(true);
  });

  it('gives a differently cased location the same choice', async () => {
    const session = await open([parsed('Dessel'), parsed('dessel')]);
    session.goToEvent(1);
    expect(session.currentLocationIsUnknown).toBe(true);
    expect(session.currentUnknownLocation).toBe('Dessel');

    session.setResolutionAction(session.currentUnknownLocation, 'match');
    expect(session.completedCount).toBe(0);
  });

  it('takes over a spelling the user types, keeping the choice', async () => {
    const session = await open([parsed('dessel'), parsed('dessel')]);
    session.setResolutionAction('dessel', 'create');
    session.updateCurrentEvent('location', 'Dessel');
    expect(session.currentUnknownLocation).toBe('Dessel');
    expect([...session.unknownLocations]).toEqual(['Dessel']);
    expect(session.locationResolutions['Dessel']).toMatchObject({ action: 'create' });
    expect(session.locationResolutions['dessel']).toBeUndefined();

    await session.handleImport();
    expect(vi.mocked(EventsService.createLocation).mock.calls.map(([location]) => location.name)).toEqual(['Dessel']);
  });

  it('keeps one choice when the spelling changes while its location is being created', async () => {
    let session: ImportSession;
    vi.mocked(EventsService.createLocation).mockImplementationOnce(async () => {
      session.updateCurrentEvent('location', 'Dessel');
      return { id: 'loc-new', name: 'dessel' } as Location;
    });
    vi.mocked(ImportService.importEvents).mockRejectedValueOnce(new Error('offline'));
    session = await open([parsed('dessel')]);
    session.setResolutionAction('dessel', 'create');

    await session.handleImport();
    expect(Object.keys(session.locationResolutions)).toEqual(['Dessel']);
    expect(session.locationResolutions['Dessel']).toMatchObject({ action: 'match', locationId: 'loc-new' });
  });

  it('blocks the confirm step until a match is picked', async () => {
    const session = await open([parsed('Dessel')]);
    session.setResolutionAction('Dessel', 'match');
    expect(session.canProceedToConfirm).toBe(false);
    expect(session.completedCount).toBe(0);

    session.setMatchLocation('Dessel', genk.id);
    expect(session.canProceedToConfirm).toBe(true);
    expect(session.completedCount).toBe(1);
  });

  it('blocks the import until the Maps link is confirmed, and again after an edit', async () => {
    const session = await open([parsed('Dessel')]);
    session.setResolutionAction('Dessel', 'create');
    session.proceedToConfirm();
    expect(session.canImport).toBe(false);

    session.confirmMapsUrl('Dessel');
    expect(session.canImport).toBe(true);

    session.setCreateLocationField('Dessel', 'city', 'Retie');
    expect(session.canImport).toBe(false);
  });

  it('moves between events and stops at both ends', async () => {
    const session = await open([parsed('Genk'), parsed('Genk')]);
    session.prevEvent();
    expect(session.currentEventIndex).toBe(0);
    session.nextEvent();
    session.nextEvent();
    expect(session.currentEventIndex).toBe(1);

    session.proceedToConfirm();
    session.jumpToEvent(0);
    expect([session.step, session.currentEventIndex]).toEqual(['edit', 0]);
  });

  it('creates new locations, imports for the team and resets', async () => {
    const session = await open([parsed('Dessel')], 't1', [{ id: 't1', name: 'Team One' } as Team]);
    expect(session.teamName).toBe('Team One');
    session.setResolutionAction('Dessel', 'create');
    await session.handleImport();

    expect(EventsService.createLocation).toHaveBeenCalledWith(expect.objectContaining({ name: 'Dessel' }));
    expect(ImportService.importEvents).toHaveBeenCalledWith(
      [expect.objectContaining({ location_id: 'loc-new' })],
      'events.csv',
      'u1',
      't1',
    );
    expect(session.success).toBe('Successfully imported events (1 added, 0 updated).');
    expect(session.parsedEvents).toEqual([]);
    expect(importStore.setUploading).toHaveBeenLastCalledWith(false);
  });

  it('keeps the events and shows the failure when the import throws', async () => {
    vi.mocked(ImportService.importEvents).mockRejectedValue(new Error('boom'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const session = await open([parsed('Genk')]);
    await session.handleImport();

    expect(session.error).toBe('Failed to import events');
    expect(session.parsedEvents).toHaveLength(1);
    expect(session.importing).toBe(false);
  });

  it('does not create a location that no event uses any more', async () => {
    const session = await open([parsed('Dessel')]);
    session.setResolutionAction('Dessel', 'create');
    session.updateCurrentEvent('location', 'Genk');
    session.proceedToConfirm();
    expect(session.canImport).toBe(true);

    await session.handleImport();
    expect(EventsService.createLocation).not.toHaveBeenCalled();
  });

  it('links a new location to the events as they are when it has been created', async () => {
    let created = (_location: Location) => {};
    vi.mocked(EventsService.createLocation).mockReturnValue(new Promise((resolve) => (created = resolve)));
    const session = await open([parsed('Genk'), parsed('Dessel')]);
    session.setResolutionAction('Dessel', 'create');
    const importing = session.handleImport();

    // The review stays usable while the location is being created.
    session.dismissEvent(0);
    session.updateCurrentEvent('title', 'Renamed Cup');
    created({ id: 'loc-new', name: 'Zolder Track' } as Location);
    await importing;

    expect(vi.mocked(ImportService.importEvents).mock.calls[0][0]).toEqual([
      expect.objectContaining({ title: 'Renamed Cup', location_id: 'loc-new' }),
    ]);
  });

  it('reuses an already created location when a failed import is retried', async () => {
    vi.mocked(EventsService.createLocation)
      .mockResolvedValueOnce({ id: 'loc-dessel', name: 'Dessel' } as Location)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ id: 'loc-zolder', name: 'Zolder' } as Location);
    const session = await open([parsed('Dessel'), parsed('Zolder')]);
    session.setResolutionAction('Dessel', 'create');
    session.setResolutionAction('Zolder', 'create');

    await session.handleImport();
    expect(session.locationResolutions['Dessel']).toMatchObject({ action: 'match', locationId: 'loc-dessel' });

    await session.handleImport();
    expect(vi.mocked(EventsService.createLocation).mock.calls.map(([location]) => location.name)).toEqual([
      'Dessel',
      'Zolder',
      'Zolder',
    ]);
    expect(vi.mocked(ImportService.importEvents).mock.calls[0][0].map((e) => e.location_id)).toEqual([
      'loc-dessel',
      'loc-zolder',
    ]);
  });

  it('removes the link of a failed import when the choice becomes skip', async () => {
    vi.mocked(EventsService.createLocation).mockRejectedValueOnce(new Error('offline'));
    const session = await open([parsed('Dessel'), parsed('Zolder')]);
    session.setMatchLocation('Dessel', genk.id);
    session.setResolutionAction('Zolder', 'create');
    await session.handleImport();
    expect(session.parsedEvents[0].location_id).toBe(genk.id);

    session.setResolutionAction('Dessel', 'skip');
    session.setResolutionAction('Zolder', 'skip');
    await session.handleImport();
    const [events] = vi.mocked(ImportService.importEvents).mock.calls[0];
    expect(events.map((e) => [e.location_id, e.location_skipped])).toEqual([
      [undefined, true],
      [undefined, true],
    ]);
  });

  it('forgets a skip when the location text changes', async () => {
    vi.mocked(ImportService.importEvents).mockRejectedValueOnce(new Error('offline'));
    const session = await open([parsed('Dessel')]);
    await session.handleImport();
    expect(session.parsedEvents[0].location_skipped).toBe(true);

    session.updateCurrentEvent('location', 'Genk');
    expect(session.parsedEvents[0].location_skipped).toBeUndefined();
  });

  it('offers a choice for a newly typed unknown location', async () => {
    const session = await open([parsed('Genk')]);
    for (const text of ['Z', 'Zo', 'Zolder']) session.updateCurrentEvent('location', text);
    expect(session.currentLocationIsUnknown).toBe(true);
    expect(session.locationResolutions['Zolder']).toMatchObject({ action: 'skip' });

    session.setResolutionAction('Zolder', 'create');
    await session.handleImport();
    // Only the finished text counts, not what was typed on the way.
    expect(vi.mocked(EventsService.createLocation).mock.calls.map(([location]) => location.name)).toEqual(['Zolder']);
  });

  it('offers no choice for a typed location that is known', async () => {
    const session = await open([parsed('Dessel')]);
    session.updateCurrentEvent('location', 'Genk');
    expect(session.currentLocationIsUnknown).toBe(false);
  });

  it('keeps a choice when the text is changed and typed again', async () => {
    const session = await open([parsed('Dessel')]);
    session.setMatchLocation('Dessel', genk.id);
    session.updateCurrentEvent('location', 'Dessel 2');
    session.updateCurrentEvent('location', 'Dessel');
    expect(session.locationResolutions['Dessel']).toMatchObject({ action: 'match', locationId: genk.id });
  });

  it('drops the link of a failed import when the location text changes', async () => {
    vi.mocked(ImportService.importEvents).mockRejectedValueOnce(new Error('offline'));
    const session = await open([parsed('Dessel')]);
    session.setMatchLocation('Dessel', genk.id);
    await session.handleImport();
    session.updateCurrentEvent('location', 'Zolder');

    await session.handleImport();
    expect(vi.mocked(ImportService.importEvents).mock.calls[1][0][0].location_id).toBeUndefined();
  });

  it('lists row errors from a partial import', async () => {
    vi.mocked(ImportService.importEvents).mockResolvedValue({
      success: false,
      imported: 0,
      added: 0,
      updated: 0,
      errors: [{ row: 1, error: 'Title is required' }],
    });
    const session = await open([parsed('Genk')]);
    await session.handleImport();

    expect(session.success).toBe('Imported events with 1 errors (0 added, 0 updated).');
    expect(session.error).toBe('Row 1: Title is required');
  });

  const existing = { id: 'old', title: 'Cup', date: '2090-01-02', end_date: null, location: 'Genk', location_id: null };

  it('skips a certain duplicate and says so when nothing is left', async () => {
    vi.mocked(ImportService.getExistingEvents).mockResolvedValue([{ ...existing, date: '2090-01-01' }]);
    const session = await open([parsed('Genk')]);

    expect(session.skippedDuplicates).toHaveLength(1);
    expect(session.info).toBe('The only event in this file already exists. There is nothing to import.');
    expect(session.selectedFile).toBeNull();
  });

  it('asks for a choice on a doubtful match', async () => {
    vi.mocked(ImportService.getExistingEvents).mockResolvedValue([existing]);
    const session = await open([parsed('Genk')]);
    expect(session.canProceedToConfirm).toBe(false);

    session.chooseUpdate('old');
    expect(session.parsedEvents[0].match).toMatchObject({ decision: 'update', matchId: 'old' });
    expect(session.canProceedToConfirm).toBe(true);

    session.chooseAddAsNew();
    expect(session.parsedEvents[0].match).toMatchObject({ decision: 'new', matchId: undefined });
  });

  it("dismisses and restores an event, and drops its location's requirements meanwhile", async () => {
    const session = await open([parsed('Genk'), parsed('Dessel')]);
    session.setResolutionAction('Dessel', 'match');
    session.dismissEvent(1);
    expect(session.canProceedToConfirm).toBe(true);

    session.restoreEvent(0);
    expect(session.parsedEvents).toHaveLength(2);
    expect(session.currentEventIndex).toBe(1);
    expect(session.canProceedToConfirm).toBe(false);
  });

  it('returns to the upload step when the last event is dismissed', async () => {
    const session = await open([parsed('Genk')]);
    session.dismissEvent(0);
    expect(session.selectedFile).toBeNull();
    expect(session.info).toBe('No events left to import.');
  });

  it('leaves no half-matched review behind when the check for existing events fails', async () => {
    vi.mocked(ImportService.getExistingEvents).mockRejectedValue(new Error('boom'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const session = await open([parsed('Genk')]);

    expect(session.parsedEvents).toEqual([]);
    expect(session.error).not.toBe('');
  });
});

describe('ImportSession unknown event types', () => {
  const withType = (event_type: string, location = 'Genk'): ParsedEvent => ({ ...parsed(location), event_type });

  it('leaves an unknown type unset and blocks the confirm step instead of using the first type', async () => {
    const session = await open([withType('Freestyle'), withType('Race')]);
    expect([...session.unknownTypes]).toEqual(['Freestyle']);
    expect(session.parsedEvents.map((e) => e.event_type_id)).toEqual(['', 'race']);
    expect(session.currentTypeIsUnknown).toBe(true);
    expect(session.canProceedToConfirm).toBe(false);
  });

  it('shows rows that differ only in case the same choice', async () => {
    const session = await open([withType('Freestyle'), withType('freestyle')]);
    session.setTypeAction('Freestyle', 'create');
    session.goToEvent(1);
    expect(session.currentTypeText).toBe('Freestyle');
    expect(session.typeResolutions[session.currentTypeText]?.action).toBe('create');
  });

  it('maps an unknown type to an existing one without creating anything', async () => {
    const session = await open([withType('Freestyle'), withType('freestyle')]);
    session.setTypeMatch('Freestyle', 'race');
    expect(session.parsedEvents.map((e) => e.event_type_id)).toEqual(['race', 'race']);
    expect(session.canProceedToConfirm).toBe(true);
    session.proceedToConfirm();
    await session.handleImport();
    expect(EventsService.createEventType).not.toHaveBeenCalled();
  });

  it('creates the type once and gives all its rows the new id', async () => {
    vi.mocked(EventsService.createEventType).mockResolvedValue({ id: 'ft', name: 'Freestyle' } as EventType);
    const session = await open([withType('Freestyle'), withType('freestyle')]);
    session.setTypeAction('Freestyle', 'create');
    session.setTypeField('Freestyle', 'color_code', '#ce4589');
    expect(session.canProceedToConfirm).toBe(true);
    expect(session.typeNameFor(session.parsedEvents[0]!)).toBe('New: Freestyle');
    session.proceedToConfirm();
    await session.handleImport();
    expect(EventsService.createEventType).toHaveBeenCalledTimes(1);
    expect(EventsService.createEventType).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Freestyle', team_id: null }),
    );
    const imported = vi.mocked(ImportService.importEvents).mock.calls[0]![0];
    expect(imported.map((e) => e.event_type_id)).toEqual(['ft', 'ft']);
  });

  it('lets a non-admin map but not create', async () => {
    adminRef.value = false;
    const session = await open([withType('Freestyle')]);
    expect(session.canCreateTypes).toBe(false);
    session.setTypeAction('Freestyle', 'create');
    expect(session.typeResolutions['Freestyle']).toEqual({ action: 'map' });
    expect(session.canProceedToConfirm).toBe(false);
  });

  it('blocks the import while the new type has no valid name or code', async () => {
    const session = await open([withType('Freestyle')]);
    session.setTypeAction('Freestyle', 'create');
    session.setTypeField('Freestyle', 'short_code', 'TOOLONG');
    expect(session.typeProblem).toContain('short code');
    expect(session.canProceedToConfirm).toBe(false);
  });

  it('gives a restored row the type choice made while it was dismissed', async () => {
    const session = await open([withType('Freestyle'), withType('freestyle')]);
    session.setTypeAction('Freestyle', 'create');
    session.dismissEvent(1);
    session.setTypeMatch('Freestyle', 'race');
    session.restoreEvent(0);
    expect(session.parsedEvents.map((e) => e.event_type_id)).toEqual(['race', 'race']);
  });

  it('rejects two unknown types given the same new name', async () => {
    const session = await open([withType('Freestyle'), withType('Free style')]);
    session.setTypeAction('Freestyle', 'create');
    session.setTypeAction('Free style', 'create');
    session.setTypeField('Freestyle', 'color_code', '#ce4589');
    session.setTypeField('Free style', 'color_code', '#ce4589');
    session.setTypeField('Free style', 'name', 'freestyle');
    expect(session.typeProblem).toContain('Another new type');
    expect(session.canProceedToConfirm).toBe(false);
  });

  it('needs no choice when every row of the type was set by hand', async () => {
    const session = await open([withType('Freestyle')]);
    session.parsedEvents[0]!.event_type_id = 'race';
    expect(session.activeUnknownTypes).toEqual([]);
    expect(session.canProceedToConfirm).toBe(true);
  });
});
