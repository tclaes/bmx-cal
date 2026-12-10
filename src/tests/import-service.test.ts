import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ParsedEvent } from '@types';

const { mockFrom, mockGetEventTypes, mockGetLocations } = vi.hoisted(() => ({
  mockFrom: vi.fn(),
  mockGetEventTypes: vi.fn(),
  mockGetLocations: vi.fn(),
}));

vi.mock('../data/supabase', () => ({ supabase: { from: mockFrom } }));
vi.mock('../libs/core/services/events.service', () => ({
  EventsService: { getEventTypes: mockGetEventTypes, getLocations: mockGetLocations },
}));

import { ImportService } from '../libs/core/services/import.service';

const insert = vi.fn();
const update = vi.fn();
const updateEq = vi.fn();
const updateScope = vi.fn();
const updateIs = vi.fn();
let updatedRows: Array<{ id: string }> = [{ id: 'ev-9' }];
let updateError: { message: string } | null = null;
const logInsert = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  mockGetEventTypes.mockResolvedValue([{ id: 'type-1', name: 'Race' }]);
  mockGetLocations.mockResolvedValue([]);
  insert.mockReturnValue({ select: () => Promise.resolve({ data: [{ id: 'new' }], error: null }) });
  updatedRows = [{ id: 'ev-9' }];
  updateError = null;
  const finish = { select: () => Promise.resolve({ data: updateError ? null : updatedRows, error: updateError }) };
  updateScope.mockReturnValue(finish);
  updateIs.mockReturnValue(finish);
  updateEq.mockReturnValue({ eq: updateScope, is: updateIs });
  update.mockReturnValue({ eq: updateEq });
  logInsert.mockResolvedValue({ error: null });
  mockFrom.mockImplementation((table: string) =>
    table === 'import_logs' ? { insert: logInsert } : { insert, update },
  );
});

const parsed = (title: string, extra: Partial<ParsedEvent> = {}): ParsedEvent => ({
  title,
  date: '2026-04-12',
  location: 'Zolder',
  event_type_id: 'type-1',
  ...extra,
});

describe('ImportService.importEvents', () => {
  it('does not link a skipped location to a record that contains it', async () => {
    mockGetLocations.mockResolvedValue([{ id: 'loc-park', name: 'BMX Mol Park' }]);

    await ImportService.importEvents([parsed('Cup', { location: 'BMX Mol', location_skipped: true })], 'f.pdf', 'u1');

    expect(insert.mock.calls[0][0][0].location_id).toBeUndefined();
  });

  it.each([
    ['Dessel', 'E', undefined],
    ['BMX Mol', 'Mol', undefined],
    ['Mol', 'Mol', 'loc-1'],
    ['BMX Zolder', 'Zolder', 'loc-1'],
  ])('links %s against location %s only by whole name or a long enough part', async (text, name, expected) => {
    mockGetLocations.mockResolvedValue([{ id: 'loc-1', name }]);

    await ImportService.importEvents([parsed('Cup', { location: text })], 'f.pdf', 'u1');

    expect(insert.mock.calls[0][0][0].location_id).toBe(expected);
  });

  it('creates events without a decision and never matches by title and date', async () => {
    const result = await ImportService.importEvents([parsed('TC 2 Zolder')], 'f.pdf', 'u1');

    expect(insert).toHaveBeenCalledTimes(1);
    expect(insert.mock.calls[0][0]).toHaveLength(1);
    expect(update).not.toHaveBeenCalled();
    expect(result).toMatchObject({ success: true, imported: 1, added: 1, updated: 0 });
  });

  it('creates an event the user chose to add as new', async () => {
    const match = { status: 'doubt' as const, candidates: [], decision: 'new' as const };
    await ImportService.importEvents([parsed('TC 2 Zolder', { match })], 'f.pdf', 'u1');

    expect(insert).toHaveBeenCalledTimes(1);
    expect(update).not.toHaveBeenCalled();
  });

  it('updates only the chosen existing event, leaving status and team alone', async () => {
    const match = { status: 'doubt' as const, candidates: [], decision: 'update' as const, matchId: 'ev-9' };
    const result = await ImportService.importEvents([parsed('TC 2 Zolder', { match })], 'f.pdf', 'u1', 'team-1');

    expect(insert).not.toHaveBeenCalled();
    expect(updateEq).toHaveBeenCalledWith('id', 'ev-9');
    const changes = update.mock.calls[0][0];
    expect(changes).toMatchObject({ title: 'TC 2 Zolder', date: '2026-04-12' });
    expect(changes).not.toHaveProperty('status');
    expect(changes).not.toHaveProperty('team_id');
    expect(changes.updated_at).toEqual(expect.any(String));
    expect(updateScope).toHaveBeenCalledWith('team_id', 'team-1');
    expect(result).toMatchObject({ success: true, imported: 1, added: 0, updated: 1 });
  });

  it('reports a failed update with its row instead of counting it', async () => {
    updateError = { message: 'denied' };
    const match = { status: 'doubt' as const, candidates: [], decision: 'update' as const, matchId: 'ev-9' };
    const result = await ImportService.importEvents([parsed('TC 2 Zolder', { match })], 'f.pdf', 'u1');

    expect(result).toMatchObject({ success: false, imported: 0, updated: 0, errors: [{ row: 1, error: 'denied' }] });
  });

  it('limits an update of a public import to public events', async () => {
    const match = { status: 'doubt' as const, candidates: [], decision: 'update' as const, matchId: 'ev-9' };
    await ImportService.importEvents([parsed('TC 2 Zolder', { match })], 'f.pdf', 'u1');

    expect(updateIs).toHaveBeenCalledWith('team_id', null);
  });

  it('reports an update that matched no event in scope instead of counting it', async () => {
    updatedRows = [];
    const match = { status: 'doubt' as const, candidates: [], decision: 'update' as const, matchId: 'other-team-event' };
    const result = await ImportService.importEvents([parsed('TC 2 Zolder', { match })], 'f.pdf', 'u1');

    expect(result).toMatchObject({ success: false, updated: 0, errors: [{ row: 1, error: 'Event was not found or could not be updated' }] });
  });

  it('does not blank fields the file does not provide when updating', async () => {
    const match = { status: 'doubt' as const, candidates: [], decision: 'update' as const, matchId: 'ev-9' };
    await ImportService.importEvents([parsed('TC 2 Zolder', { match, location: '', description: '' })], 'f.pdf', 'u1');

    const changes = update.mock.calls[0][0];
    expect(changes).not.toHaveProperty('location');
    expect(changes).not.toHaveProperty('description');
    expect(changes).not.toHaveProperty('start_time');
    expect(changes).toMatchObject({ title: 'TC 2 Zolder' });
  });

  it('clears a stored end date that would now lie before the new start date', async () => {
    const stored = { id: 'ev-9', title: 'Cup', date: '2027-05-10', end_date: '2027-05-11', location: 'Genk', location_id: null };
    const match = { status: 'doubt' as const, candidates: [stored], decision: 'update' as const, matchId: 'ev-9' };
    await ImportService.importEvents([parsed('Cup', { match, date: '2027-05-12' })], 'f.pdf', 'u1');

    expect(update.mock.calls[0][0]).toMatchObject({ date: '2027-05-12', end_date: null });
  });

  it('keeps a stored end date that is still valid', async () => {
    const stored = { id: 'ev-9', title: 'Cup', date: '2027-05-10', end_date: '2027-05-11', location: 'Genk', location_id: null };
    const match = { status: 'doubt' as const, candidates: [stored], decision: 'update' as const, matchId: 'ev-9' };
    await ImportService.importEvents([parsed('Cup', { match, date: '2027-05-10' })], 'f.pdf', 'u1');

    expect(update.mock.calls[0][0]).not.toHaveProperty('end_date');
  });

  it('unlinks the old location record when the file names a location that has no record', async () => {
    const stored = { id: 'ev-9', title: 'Cup', date: '2027-05-10', end_date: null, location: 'Genk', location_id: 'loc-1' };
    const match = { status: 'doubt' as const, candidates: [stored], decision: 'update' as const, matchId: 'ev-9' };
    await ImportService.importEvents([parsed('Cup', { match, date: '2027-05-10', location: 'Zolder' })], 'f.pdf', 'u1');

    expect(update.mock.calls[0][0]).toMatchObject({ location: 'Zolder', location_id: null });
  });

  it('lets only the first of two rows update the same event', async () => {
    const match = { status: 'doubt' as const, candidates: [], decision: 'update' as const, matchId: 'ev-9' };
    const result = await ImportService.importEvents(
      [parsed('First', { match }), parsed('Second', { match })], 'f.pdf', 'u1');

    expect(update).toHaveBeenCalledTimes(1);
    expect(update.mock.calls[0][0]).toMatchObject({ title: 'First' });
    expect(result).toMatchObject({ updated: 1, errors: [{ row: 2, error: 'Another row already updates this event' }] });
  });

  it('keeps invalid rows out and reports them', async () => {
    const result = await ImportService.importEvents([parsed(''), parsed('Valid')], 'f.pdf', 'u1');

    expect(result.added).toBe(1);
    expect(result.errors).toEqual([{ row: 1, error: 'Title is required' }]);
  });
});

describe('ImportService.getExistingEvents', () => {
  const chain = (rows: unknown[]) => {
    const q: Record<string, unknown> = {};
    q.eq = vi.fn(() => q);
    q.is = vi.fn(() => q);
    q.then = (resolve: (v: unknown) => void) => resolve({ data: rows, error: null });
    return q;
  };

  it('limits to the team when one is given', async () => {
    const q = chain([{ id: 'a' }]);
    mockFrom.mockReturnValue({ select: () => q });
    expect(await ImportService.getExistingEvents('team-1')).toEqual([{ id: 'a' }]);
    expect(q.eq).toHaveBeenCalledWith('team_id', 'team-1');
  });

  it('limits to public events without a team', async () => {
    const q = chain([]);
    mockFrom.mockReturnValue({ select: () => q });
    await ImportService.getExistingEvents();
    expect(q.is).toHaveBeenCalledWith('team_id', null);
  });
});
