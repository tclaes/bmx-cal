import { describe, it, expect } from 'vitest';
import type { ParsedEvent, ExistingEventLite } from '@types';
import {
  classifyParsedEvents,
  compareTitles,
  normalizeTitle,
} from '../shared/utils/event-matching';

const parsed = (title: string, date: string, location = '', extra: Partial<ParsedEvent> = {}): ParsedEvent => ({
  title,
  date,
  location,
  ...extra,
});

let nextId = 0;
const existing = (title: string, date: string, location = '', extra: Partial<ExistingEventLite> = {}): ExistingEventLite => ({
  id: `e${++nextId}`,
  title,
  date,
  end_date: null,
  location,
  location_id: null,
  ...extra,
});

describe('normalizeTitle', () => {
  it('ignores case, accents, punctuation and noise words', () => {
    expect(normalizeTitle('BMX Race: Wilrijk (2026)')).toBe('wilrijk');
    expect(normalizeTitle('Régionale wedstrijd – Wilrijk')).toBe('regionale wilrijk');
  });

  it('keeps a title that only consists of noise words, without the season year', () => {
    expect(normalizeTitle('BMX Race')).toBe('bmx race');
    expect(normalizeTitle('BMX Race 2026')).toBe('bmx race');
    expect(normalizeTitle('BMX Race 2027')).toBe('bmx race');
  });
});

describe('compareTitles', () => {
  it('detects same, similar and different titles', () => {
    expect(compareTitles('TC 1 Ranst', 'tc 1  ranst')).toBe('same');
    expect(compareTitles('TC 1 Ranst', 'TC 1 Ranst (Antwerpen)')).toBe('similar');
    expect(compareTitles('3 nationscup Antoing', '3 Nations Cup Antoing')).toBe('similar');
    expect(compareTitles('TC 1 Ranst', 'CW 1 Quaregnon')).toBe('none');
    expect(compareTitles('', 'TC 1 Ranst')).toBe('none');
  });
});

describe('classifyParsedEvents', () => {
  it('marks the same title on the same date as a certain duplicate', () => {
    const e = existing('TC 1 Ranst', '2026-03-29', 'Ranst');
    const [m] = classifyParsedEvents([parsed('tc 1 ranst', '2026-03-29')], [e]);
    expect(m).toEqual({ status: 'duplicate', candidates: [e] });
  });

  it('treats a different spelling on the same date with the same location as certain', () => {
    const e = existing('TC 1 Ranst (Antwerpen)', '2026-03-29', 'Ranst');
    const [m] = classifyParsedEvents([parsed('TC 1 Ranst', '2026-03-29', 'Ranst')], [e]);
    expect(m.status).toBe('duplicate');
  });

  it.each([1, 3])('flags a date moved by %i day(s) with the same title as doubt', (days) => {
    const e = existing('TC 2 Zolder', '2026-04-12');
    const date = `2026-04-${String(12 + days).padStart(2, '0')}`;
    const [m] = classifyParsedEvents([parsed('TC 2 Zolder', date)], [e]);
    expect(m).toEqual({ status: 'doubt', candidates: [e] });
  });

  it('flags a similar title on the same date without a known location as doubt', () => {
    const e = existing('TC 1 Ranst (Antwerpen)', '2026-03-29');
    const [m] = classifyParsedEvents([parsed('TC 1 Ranst', '2026-03-29')], [e]);
    expect(m.status).toBe('doubt');
  });

  it('flags another event at the same location within 3 days as doubt', () => {
    const e = existing('Club race', '2026-05-10', 'Blegny');
    const [m] = classifyParsedEvents([parsed('TC 3', '2026-05-12', 'Blegny')], [e]);
    expect(m.status).toBe('doubt');
  });

  it('matches the location through its id', () => {
    const e = existing('Club race', '2026-05-10', 'Blegny track', { location_id: 'loc1' });
    const [m] = classifyParsedEvents([parsed('TC 3', '2026-05-11', 'Other name', { location_id: 'loc1' })], [e]);
    expect(m.status).toBe('doubt');
  });

  it('flags the same unique title on a far-away date as doubt', () => {
    const e = existing('BK Pump Track', '2026-07-05');
    const [m] = classifyParsedEvents([parsed('BK Pump Track', '2026-07-12')], [e]);
    expect(m).toEqual({ status: 'doubt', candidates: [e] });
  });

  it('does not offer the same title from another season', () => {
    const [m] = classifyParsedEvents([parsed('BK Pump Track', '2026-07-12')], [existing('BK Pump Track', '2025-07-13')]);
    expect(m.status).toBe('new');
  });

  it('does not match a very short location inside a longer one', () => {
    const e = existing('Club race', '2026-05-10', 'Dour Zolder Circuit');
    const [m] = classifyParsedEvents([parsed('TC 3', '2026-05-11', 'Do')], [e]);
    expect(m.status).toBe('new');
  });

  it('uses the end date of a multi-day existing event only as data, matching on the start date', () => {
    const e = existing('3 nationscup Antoing', '2026-05-02', 'Antoing', { end_date: '2026-05-03' });
    const [m] = classifyParsedEvents([parsed('3 nationscup Antoing', '2026-05-02', 'Antoing')], [e]);
    expect(m.status).toBe('duplicate');
  });

  it('ignores a same title on another date when the title repeats in the file', () => {
    const e = existing('Training Kessel-Lo', '2026-04-01');
    const result = classifyParsedEvents(
      [parsed('Training Kessel-Lo', '2026-04-15'), parsed('Training Kessel-Lo', '2026-04-22')],
      [e],
    );
    expect(result.map(r => r.status)).toEqual(['new', 'new']);
  });

  it('does not offer a certain duplicate as a doubtful candidate for another event', () => {
    const e = existing('3 nationscup Antoing', '2026-05-02');
    const result = classifyParsedEvents(
      [parsed('3 nationscup Antoing', '2026-05-02'), parsed('3 nationscup Antoing', '2026-05-03')],
      [e],
    );
    expect(result.map(r => r.status)).toEqual(['duplicate', 'new']);
  });

  it('reports a new event when nothing is close', () => {
    const [m] = classifyParsedEvents([parsed('CW 1 Quaregnon', '2026-03-22')], [existing('TC 1 Ranst', '2026-03-29')]);
    expect(m).toEqual({ status: 'new', candidates: [] });
  });

  it('puts a certain match before doubtful ones and caps the candidates at 3', () => {
    const close = [1, 2, 3].map(d => existing('Zolder race', `2026-04-0${d}`));
    const exact = existing('Zolder race', '2026-04-05');
    const doubtful = classifyParsedEvents([parsed('Zolder', '2026-04-04')], [...close, exact]);
    expect(doubtful[0].status).toBe('doubt');
    expect(doubtful[0].candidates).toHaveLength(3);
    expect(['2026-04-03', '2026-04-05']).toContain(doubtful[0].candidates[0].date);
    const certain = classifyParsedEvents([parsed('Zolder race', '2026-04-05')], [...close, exact]);
    expect(certain[0]).toEqual({ status: 'duplicate', candidates: [exact] });
  });

  it('returns matches in the order of the parsed events', () => {
    const e = existing('TC 1 Ranst', '2026-03-29');
    const result = classifyParsedEvents([parsed('New one', '2026-09-01'), parsed('TC 1 Ranst', '2026-03-29')], [e]);
    expect(result.map(r => r.status)).toEqual(['new', 'duplicate']);
  });
});
