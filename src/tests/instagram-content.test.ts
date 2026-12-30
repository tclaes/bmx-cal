// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { buildCard } from '../../supabase/functions/instagram-post/card';
import {
  findWarnings,
  nextPeriod,
  periodFrom,
  selectEntries,
  type RaceRow,
} from '../../supabase/functions/instagram-post/races';
import { buildAltText, buildCaption, MAX_ALT_TEXT, MAX_CAPTION } from '../../supabase/functions/instagram-post/texts';

const PERIOD = { start: '2027-03-05', end: '2027-03-11' };
const EC = { name: 'European Cup', short_code: 'EC', color_code: '#ef4444', custom_color: false };
const CV = { name: 'Cycling Vlaanderen', short_code: 'CV', color_code: '#f59e0b', custom_color: false };

const race = (overrides: Partial<RaceRow> = {}): RaceRow => ({
  title: 'Regionale wedstrijd Wilrijk',
  date: '2027-03-07',
  end_date: null,
  status: 'upcoming',
  location: 'Wilrijk',
  location_id: 'wilrijk',
  event_types: CV,
  locations: { name: 'Wilrijk', city: 'Wilrijk', country: 'Belgium' },
  ...overrides,
});
const verona = (title: string, date: string, end_date: string | null = null) =>
  race({
    title,
    date,
    end_date,
    location_id: 'verona',
    event_types: EC,
    locations: { name: 'Verona (ITA)', city: 'Verona', country: 'Italy' },
  });
const WEEKEND = [
  verona('European Cup Round 1 Verona IT', '2027-03-05', '2027-03-05'),
  verona('European Cup Round 1/2 Verona IT', '2027-03-06'),
  race(),
  verona('European Cup Round 2 Verona IT', '2027-03-07'),
];

describe('period', () => {
  it.each([
    ['Wednesday', '2027-03-03T17:00:00Z', '2027-03-05'],
    ['Thursday', '2027-03-04T17:00:00Z', '2027-03-05'],
    ['Friday: the next one', '2027-03-05T00:00:00Z', '2027-03-12'],
    ['across a year', '2026-12-30T17:00:00Z', '2027-01-01'],
  ])('starts on the first Friday after %s', (_day, now, start) => {
    expect(nextPeriod(new Date(now)).start).toBe(start);
  });

  it('runs up to and including the next Thursday', () => {
    expect(periodFrom('2027-03-05')).toEqual(PERIOD);
  });

  it.each(['2027-03-06', '2027-02-30', '05-03-2027', ''])('refuses %j', (text) => {
    expect(periodFrom(text)).toBeNull();
  });
});

describe('selectEntries', () => {
  it('combines the days of one race, with the type as name when the titles differ, Belgium first', () => {
    const entries = selectEntries(WEEKEND, PERIOD);
    expect(entries.map(({ title, from, to }) => [title, from, to])).toEqual([
      ['Regionale wedstrijd Wilrijk', '2027-03-07', '2027-03-07'],
      ['European Cup', '2027-03-05', '2027-03-07'],
    ]);
    expect(entries[1]!.country).toEqual({ nl: 'Italië', fr: 'Italie' });
    expect(entries[0]!.country).toBeNull();
  });

  it('keeps the title when every day has the same one', () => {
    const rows = [race({ date: '2027-03-06' }), race({ date: '2027-03-07' })];
    expect(selectEntries(rows, PERIOD)).toMatchObject([
      { title: 'Regionale wedstrijd Wilrijk', from: '2027-03-06', to: '2027-03-07' },
    ]);
  });

  it('keeps two races at the same track apart when a day lies between them', () => {
    expect(selectEntries([race({ date: '2027-03-06' }), race({ date: '2027-03-08' })], PERIOD)).toHaveLength(2);
  });

  it('combines rows without a location on their title', () => {
    const row = (date: string, title = 'Sakarya') => race({ title, date, location_id: null, locations: null });
    expect(selectEntries([row('2027-03-06'), row('2027-03-07'), row('2027-03-07', 'Other')], PERIOD)).toHaveLength(2);
  });

  it('leaves out cancelled races and races outside the period', () => {
    const rows = [race({ status: 'cancelled' }), race({ date: '2027-03-04' }), race({ date: '2027-03-12' })];
    expect(selectEntries(rows, PERIOD)).toEqual([]);
  });

  it('never shows a day outside the period, and warns about such a race', () => {
    const rows = [race({ end_date: '2027-04-07' })];
    expect(selectEntries(rows, PERIOD)).toMatchObject([{ from: '2027-03-07', to: '2027-03-11' }]);
    expect(findWarnings(rows, PERIOD)).toEqual([expect.stringContaining('2027-04-07')]);
  });

  it('ignores an end date before the start', () => {
    expect(selectEntries([race({ end_date: '2027-03-01' })], PERIOD)).toMatchObject([{ to: '2027-03-07' }]);
  });

  it('lists a race without a country after the Belgian ones and warns about it', () => {
    const unknown = race({ title: 'A race', date: '2027-03-05', location_id: null, locations: null, location: 'China' });
    expect(selectEntries([unknown, race()], PERIOD).map((entry) => entry.place)).toEqual(['Wilrijk', 'China']);
    expect(findWarnings([unknown, race()], PERIOD)).toEqual([expect.stringContaining('no country')]);
  });
});

describe('caption and alt text', () => {
  it('lists every race in Dutch, then in French', () => {
    expect(buildCaption(selectEntries(WEEKEND, PERIOD))).toBe(
      `Raceweekend 5–7 maart
• zo 7: Regionale wedstrijd Wilrijk
• vr–zo 5–7: European Cup (Verona, Italië)
Alle info: bmxkalender.be (link in bio)

Week-end de course 5–7 mars
• dim 7 : Regionale wedstrijd Wilrijk
• ven–dim 5–7 : European Cup (Verona, Italie)
Toutes les infos : bmxkalender.be (lien en bio)

#bmx #bmxracing #bmxrace #bmxbelgium #bmxkalender`,
    );
  });

  it('names both months when the races cross a month', () => {
    const period = { start: '2027-05-28', end: '2027-06-03' };
    const rows = [race({ date: '2027-05-30' }), race({ date: '2027-06-01', title: 'Other', location_id: 'b' })];
    expect(buildCaption(selectEntries(rows, period))).toContain('Raceweekend 30–1 mei–juni');
  });

  it('stays within the limits of Instagram and says how many races are left', () => {
    const rows = Array.from({ length: 60 }, (_, i) => race({ title: `Race number ${i}`, location_id: `${i}` }));
    const entries = selectEntries(rows, PERIOD);
    expect(entries).toHaveLength(60);
    expect(buildCaption(entries).length).toBeLessThanOrEqual(MAX_CAPTION);
    expect(buildCaption(entries)).toMatch(/• \+ \d+ andere races/);
    expect(buildAltText(entries).length).toBeLessThanOrEqual(MAX_ALT_TEXT);
  });
});

describe('card', () => {
  it('shows the dates, the plate, the title, the place and the country', () => {
    const svg = buildCard(selectEntries(WEEKEND, PERIOD));
    for (const text of ['5–7', 'MAART · MARS', 'zo · dim 7', 'European Cup', 'Verona, Italië · Italie', '>EC<', '>CV<']) {
      expect(svg).toContain(text);
    }
  });

  it.each([
    [5, 5, false],
    [6, 4, true],
  ])('with %i races shows %i of them', (count, shown, more) => {
    const rows = Array.from({ length: count }, (_, i) => race({ title: `Race ${i}`, location_id: `${i}` }));
    const svg = buildCard(selectEntries(rows, PERIOD));
    expect(svg.match(/>Race \d</g)).toHaveLength(shown);
    expect(svg.includes('+ 2 andere races')).toBe(more);
  });

  it('escapes text and cuts off a very long title', () => {
    const svg = buildCard(selectEntries([race({ title: `<b>"A&B" ${'very long '.repeat(20)}` })], PERIOD));
    expect(svg).toContain('&lt;b&gt;&quot;A&amp;B&quot;');
    expect(svg).toContain('…');
    expect(svg).not.toContain('<b>');
  });

  it('escapes the color of a custom type', () => {
    const type = { name: 'Dare2Race', short_code: 'DAR', color_code: '"/><script>', custom_color: true };
    expect(buildCard(selectEntries([race({ event_types: type })], PERIOD))).not.toContain('<script>');
  });
});
