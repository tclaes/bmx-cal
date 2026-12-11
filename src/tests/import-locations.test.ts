import { describe, it, expect } from 'vitest';
import {
  assignLocationId,
  buildMapsUrl,
  findUnknownLocations,
  isEventComplete,
  listedLocation,
  resolutionSummary,
} from '@shared/import/locations';
import type { Location, ParsedEvent } from '@types';

const genk = { id: 'loc-genk', name: 'Genk' } as Location;
const at = (location?: string, event_type_id = 'cv'): ParsedEvent => ({
  title: 'Race',
  date: '2090-01-01',
  location,
  event_type_id,
});

describe('findUnknownLocations', () => {
  it('lists each unmatched location text once, ignoring case', () => {
    const events = [at(' Dessel '), at('dessel'), at('GENK'), at('BMX Genk'), at(''), at(undefined)];
    expect(findUnknownLocations(events, [genk])).toEqual(['Dessel']);
  });

  it('does not match a short name by containment', () => {
    const short = [{ id: 'loc-e', name: 'E' }, { id: 'loc-mol', name: 'Mol' }] as Location[];
    const events = [at('Dessel'), at('BMX Mol'), at('mol')];
    expect(findUnknownLocations(events, short)).toEqual(['Dessel', 'BMX Mol']);
  });

  it('does not match a short text inside a longer name', () => {
    expect(findUnknownLocations([at('Gen')], [genk])).toEqual(['Gen']);
  });
});

describe('buildMapsUrl', () => {
  const query = (url: string) => new URL(url).searchParams.get('query');

  it('searches for the location text', () => {
    expect(query(buildMapsUrl('Dessel'))).toBe('BMX parcour near Dessel');
  });

  it('adds the filled-in fields and prefers the new name', () => {
    const url = buildMapsUrl('Dessel', {
      action: 'create',
      newName: ' BMX Dessel ',
      address: 'Kerkstraat 1',
      city: 'Dessel',
      country: ' ',
    });
    expect(query(url)).toBe('BMX parcour near BMX Dessel, Kerkstraat 1, Dessel');
  });
});

describe('resolutionSummary', () => {
  it('describes each choice', () => {
    const summary = (resolution: Parameters<typeof resolutionSummary>[1]) =>
      resolutionSummary('Dessel', resolution, [genk]);

    expect(summary(undefined)).toBe('Skipped');
    expect(summary({ action: 'skip' })).toBe('Skipped (no link)');
    expect(summary({ action: 'match', locationId: genk.id })).toBe('Matched: Genk');
    expect(summary({ action: 'match' })).toBe('Matched');
    expect(summary({ action: 'create' })).toBe('New: Dessel');
    expect(summary({ action: 'create', newName: 'BMX Dessel' })).toBe('New: BMX Dessel');
  });
});

describe('isEventComplete', () => {
  const unknown = new Set(['Dessel']);

  it('needs an event with a type', () => {
    expect(isEventComplete(undefined, unknown, {})).toBe(false);
    expect(isEventComplete(at('Genk', ''), unknown, {})).toBe(false);
    expect(isEventComplete(at('Genk'), unknown, {})).toBe(true);
  });

  it('waits only for a match without a chosen location', () => {
    expect(isEventComplete(at('Dessel'), unknown, { Dessel: { action: 'match' } })).toBe(false);
    expect(isEventComplete(at('Dessel'), unknown, { Dessel: { action: 'match', locationId: 'x' } })).toBe(true);
    expect(isEventComplete(at('Dessel'), unknown, { Dessel: { action: 'create' } })).toBe(true);
    expect(isEventComplete(at('Dessel'), unknown, { Dessel: { action: 'skip' } })).toBe(true);
  });
});

describe('listedLocation', () => {
  it('finds the listed spelling, ignoring case and surrounding spaces', () => {
    const unknown = new Set(['Dessel']);
    expect(listedLocation(unknown, ' dessel ')).toBe('Dessel');
    expect(listedLocation(unknown, 'Genk')).toBeUndefined();
    expect(listedLocation(unknown, undefined)).toBeUndefined();
  });

  it('makes a differently cased event wait for the same pending match', () => {
    expect(isEventComplete(at('dessel'), new Set(['Dessel']), { Dessel: { action: 'match' } })).toBe(false);
  });
});

describe('assignLocationId', () => {
  it('links every event with that location text, ignoring case', () => {
    const events = [at('Dessel'), at(' dessel '), at('Genk')];
    assignLocationId(events, 'Dessel', 'new');
    expect(events.map((e) => e.location_id)).toEqual(['new', 'new', undefined]);
  });
});
