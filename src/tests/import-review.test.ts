import { describe, it, expect } from 'vitest';
import { matchSummary, restoreDismissed, splitDuplicates, updateTargets } from '@shared/import/review';
import { locationsInUse } from '@shared/import/locations';
import type { ExistingEventLite, ImportMatch, ParsedEvent } from '@types';

const old: ExistingEventLite = { id: 'old', title: 'Old Cup', date: '2090-01-01', end_date: null, location: '', location_id: null };
const event = (title: string, review_order = 0, match?: Partial<ImportMatch>): ParsedEvent => ({
  title,
  date: '2090-01-01',
  review_order,
  ...(match ? { match: { status: 'doubt', candidates: [old], ...match } } : {}),
});
const updating = (title: string, order = 0) => event(title, order, { decision: 'update', matchId: 'old' });

describe('splitDuplicates', () => {
  it('sets duplicates aside, numbers the rest and attaches doubtful matches', () => {
    const { review, skipped } = splitDuplicates(
      [event('a'), event('b'), event('c')],
      [
        { status: 'duplicate', candidates: [old] },
        { status: 'doubt', candidates: [old] },
        { status: 'new', candidates: [] },
      ],
    );
    expect(skipped.map((s) => [s.event.title, s.existing.id])).toEqual([['a', 'old']]);
    expect(review.map((e) => [e.title, e.review_order, e.match?.status])).toEqual([
      ['b', 0, 'doubt'],
      ['c', 1, undefined],
    ]);
  });
});

describe('updateTargets', () => {
  it('lists the events updated by other rows', () => {
    expect([...updateTargets([updating('a')], 0)]).toEqual([]);
    expect([...updateTargets([updating('a')], 1)]).toEqual(['old']);
  });
});

describe('restoreDismissed', () => {
  it('puts an event back in its original place', () => {
    const { events, at } = restoreDismissed([event('a', 0), event('c', 2)], { event: event('b', 1), reason: 'dismissed' });
    expect(events.map((e) => e.title)).toEqual(['a', 'b', 'c']);
    expect(at).toBe(1);
  });

  it('clears the choice of a kept event, or when its update target is taken', () => {
    const kept = restoreDismissed([], { event: updating('b'), reason: 'kept' });
    expect(kept.events[0].match?.decision).toBeUndefined();

    const taken = restoreDismissed([updating('a')], { event: updating('b', 1), reason: 'dismissed' });
    expect(taken.events[1].match?.decision).toBeUndefined();

    const free = restoreDismissed([], { event: updating('b'), reason: 'dismissed' });
    expect(free.events[0].match?.decision).toBe('update');
  });
});

describe('matchSummary', () => {
  it('describes the choice', () => {
    expect(matchSummary(event('a', 0, {}))).toBe('Possible duplicate: choose what to do');
    expect(matchSummary(event('a', 0, { decision: 'new' }))).toBe('Possible duplicate: will be added as a new event');
    expect(matchSummary(updating('a'))).toBe('Will update "Old Cup" (2090-01-01)');
    expect(matchSummary(event('a', 0, { decision: 'update', matchId: 'gone' }))).toBe('Will update an existing event');
  });
});

describe('locationsInUse', () => {
  it('keeps the unknown locations an event still has, ignoring case', () => {
    const events = [{ title: '', date: '', location: ' dessel ' }];
    expect(locationsInUse(new Set(['Dessel', 'Retie']), events)).toEqual(['Dessel']);
  });
});
