import { describe, it, expect } from 'vitest';
import type { EventType, EventWithDetails } from '@types';
import { relatedRaces } from '../features/calendar/related-races';
import { raceStructuredData } from '../features/calendar/race-structured-data';
import { raceSummary, raceTypeExplanation, trackAddress } from '../features/calendar/race-texts';
import { oneYearBefore } from '../routes/build-races';
import { buildSitemap } from '../routes/sitemap';
import { en } from '../i18n/locales/en';

const TODAY = '2027-03-01';

const race = (id: string, o: Partial<EventWithDetails> = {}): EventWithDetails =>
  ({
    id, title: `Race ${id}`, description: '', status: 'upcoming', date: '2027-04-01', end_date: null, start_time: null,
    end_time: null, location: 'Dessel', location_id: null, location_details: null, event_type_id: 'cv',
    event_type: { id: 'cv', name: 'Cycling Vlaanderen' }, team_id: null, ...o,
  }) as EventWithDetails;

const ids = (events: EventWithDetails[]) => events.map(({ id }) => id);

describe('relatedRaces', () => {
  it('splits the upcoming races into the same track and the same type elsewhere, soonest first', () => {
    const { atTrack, ofType } = relatedRaces(race('a'), [
      race('a'),
      race('late', { date: '2027-06-01', event_type_id: 'tc' }),
      race('soon', { date: '2027-05-01' }),
      race('elsewhere', { location: 'Zolder' }),
      race('unrelated', { location: 'Zolder', event_type_id: 'tc' }),
    ], TODAY);
    expect(ids(atTrack)).toEqual(['soon', 'late']);
    expect(ids(ofType)).toEqual(['elsewhere']);
  });

  it('leaves out past, cancelled and team races', () => {
    const { atTrack } = relatedRaces(race('a'), [
      race('past', { date: '2027-02-01' }),
      race('cancelled', { status: 'cancelled' }),
      race('team', { team_id: 't1' }),
      race('ongoing', { date: '2027-02-28', end_date: TODAY }),
    ], TODAY);
    expect(ids(atTrack)).toEqual(['ongoing']);
  });

  it('gives five of each at most', () => {
    const many = Array.from({ length: 7 }, (_, i) => [race(`t${i}`), race(`z${i}`, { location: 'Zolder' })]).flat();
    const { atTrack, ofType } = relatedRaces(race('a'), many, TODAY);
    expect([atTrack.length, ofType.length]).toEqual([5, 5]);
  });

  it('compares linked locations by id, and never takes an unknown place for a track', () => {
    const linked = race('a', { location: 'Sporta Westerlo', location_id: 'w' });
    expect(ids(relatedRaces(linked, [race('b', { location: 'Westerlo', location_id: 'w' })], TODAY).atTrack)).toEqual(['b']);
    expect(relatedRaces(race('a', { location: 'TBD' }), [race('b', { location: 'TBD' })], TODAY).atTrack).toEqual([]);
  });

  it('has no races of the same type for a race without a type', () => {
    const untyped = { event_type_id: null, event_type: null };
    expect(relatedRaces(race('a', untyped), [race('b', { ...untyped, location: 'Zolder' })], TODAY).ofType).toEqual([]);
  });
});

describe('race texts', () => {
  const view = { title: 'TC Dessel', locationLabel: 'Dessel' };

  it('sums up a race in one sentence, leaving out what is not known', () => {
    expect(raceSummary(race('a'), view, en)).toBe('TC Dessel is a BMX event (Cycling Vlaanderen) on April 1, 2027 in Dessel.');
    expect(raceSummary(race('a', { event_type: null, location: 'TBD', end_date: '2027-04-02' }), view, en)).toBe(
      'TC Dessel is a BMX event from April 1, 2027 to April 2, 2027.',
    );
  });

  it('explains the known types only', () => {
    const type = (name: string) => ({ name }) as EventWithDetails['event_type'];
    expect(raceTypeExplanation(type('World Cup'), en)).toBe(en.raceTypes.wc);
    expect(raceTypeExplanation(type('Training'), en)).toBe(en.raceTypes.training);
    expect(raceTypeExplanation(type('Dare2Race'), en)).toBe('');
    expect(raceTypeExplanation(null, en)).toBe('');
  });

  it('adds the town to the address unless it is already in it', () => {
    const at = (details: object) => trackAddress(race('a', { location_details: details as never }));
    expect(at({ address: 'Sportpark 6', postal_code: '2480', city: 'Dessel' })).toBe('Sportpark 6, 2480 Dessel');
    expect(at({ address: 'Heikantsepad 2B, 5408 PX Volkel', postal_code: null, city: 'Volkel' })).toBe('Heikantsepad 2B, 5408 PX Volkel');
    expect(at({ address: null, city: 'Dessel' })).toBe('');
    expect(trackAddress(race('a'))).toBe('');
  });
});

describe('raceStructuredData', () => {
  const parse = (event: EventWithDetails) => JSON.parse(raceStructuredData(event, { title: event.title, summary: 'Sum' }));

  it('describes the race with its times, place and status', () => {
    const data = parse(race('a', { start_time: '09:30:00', end_time: '17:00:00', status: 'cancelled' }));
    expect(data).toMatchObject({
      '@type': 'SportsEvent',
      description: 'Sum',
      startDate: '2027-04-01T09:30:00',
      endDate: '2027-04-01T17:00:00',
      eventStatus: 'https://schema.org/EventCancelled',
      location: { '@type': 'Place', name: 'Dessel' },
      url: 'https://bmxkalender.be/events/a',
    });
  });

  it('ends a race without an end date on its start day and leaves out an unknown place', () => {
    const data = parse(race('a', { location: 'TBD', start_time: '09:30:00' }));
    expect(data.endDate).toBe('2027-04-01');
    expect(data).not.toHaveProperty('location');
  });

  it('names the federation of the series as organizer', () => {
    const ofType = (type: Partial<EventType>) =>
      parse(race('a', { event_type: { ...race('a').event_type!, ...type } }));
    const organizers = [
      ['World Cup', 'Union Cycliste Internationale', 'https://www.uci.org'],
      ['European Cup', 'Union Européenne de Cyclisme', 'https://www.uec.ch'],
      ['Belgian Cycling', 'Belgian Cycling', 'https://www.belgiancycling.be'],
      ['Cycling Vlaanderen', 'Cycling Vlaanderen', 'https://cycling.vlaanderen'],
      ['Wallonie Cycling', 'Fédération Cycliste Wallonie-Bruxelles', undefined],
    ];
    for (const [type, name, url] of organizers) {
      expect(ofType({ name: type }).organizer).toEqual({ '@type': 'Organization', name, url });
    }
    expect(ofType({ name: 'Renamed', short_code: 'EC' }).organizer.name).toBe('Union Européenne de Cyclisme');
    expect(ofType({ name: 'World Cup', short_code: 'EC' }).organizer.name).toBe('Union Européenne de Cyclisme');
    expect(ofType({ name: '3 Nations Cup' })).not.toHaveProperty('organizer');
    expect(ofType({ name: 'World Cup', team_id: 't1' })).not.toHaveProperty('organizer');
  });

  it('cannot end the script element it stands in', () => {
    const title = '</script><script>alert(1)</script>';
    const json = raceStructuredData(race('a', { title }), { title, summary: '' });
    expect(json).not.toContain('<');
    expect(JSON.parse(json).name).toBe(title);
  });
});

describe('build data', () => {
  it('goes back one year', () => {
    expect(oneYearBefore(new Date(2027, 2, 1))).toBe('2026-03-01');
  });

  it('writes a sitemap with full, escaped addresses and dates', () => {
    const xml = buildSitemap([{ path: '/' }, { path: '/news/a&b', lastmod: '2027-01-02T10:00:00Z' }]);
    expect(xml).toContain('<url><loc>https://bmxkalender.be/</loc></url>');
    expect(xml).toContain('<url><loc>https://bmxkalender.be/news/a&amp;b</loc><lastmod>2027-01-02</lastmod></url>');
  });
});
