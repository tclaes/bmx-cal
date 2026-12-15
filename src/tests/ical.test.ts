import { describe, it, expect } from 'vitest';
import { generateICalContent, type ICalEvent } from '../../supabase/functions/_shared/ical';

const race = (overrides: Partial<ICalEvent> = {}): ICalEvent => ({
  id: 'race-1',
  title: 'Race',
  date: '2027-05-01',
  ...overrides,
});

/** Joins folded lines again, as a calendar app does. */
const unfold = (content: string) => content.replace(/\r\n /g, '');
const lines = (content: string) => unfold(content).split('\r\n');

describe('iCal generator', () => {
  it('puts a blank line between the description and the type', () => {
    const content = generateICalContent([race({ description: 'Intro', event_type: { name: 'CV' } })]);
    expect(lines(content)).toContain('DESCRIPTION:Intro\\n\\nType: CV');
  });

  it('escapes carriage returns and separators', () => {
    const content = generateICalContent([race({ description: 'a\r\nb\rc; d, e\\f' })]);
    expect(lines(content)).toContain('DESCRIPTION:a\\nb\\nc\\; d\\, e\\\\f');
  });

  it('folds long lines at 75 octets without cutting a character', () => {
    const title = 'Wedstrijd é€🚲 '.repeat(20);
    const content = generateICalContent([race({ title })]);
    const encoder = new TextEncoder();
    expect(content.split('\r\n').every((line) => encoder.encode(line).length <= 75)).toBe(true);
    expect(lines(content)).toContain(`SUMMARY:${title}`);
  });

  it('prefixes only cancelled races, and only when a prefix is passed', () => {
    const events = [race({ status: 'cancelled' }), race({ id: 'race-2', title: 'Other', status: 'upcoming' })];

    const prefixed = lines(generateICalContent(events, { cancelledPrefix: 'AFGELAST: ' }));
    expect(prefixed).toContain('SUMMARY:AFGELAST: Race');
    expect(prefixed).toContain('SUMMARY:Other');
    expect(prefixed).not.toContain('STATUS:CANCELLED');

    expect(lines(generateICalContent(events))).toContain('SUMMARY:Race');
  });

  it('ends the calendar with CRLF', () => {
    expect(generateICalContent([race()]).endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it('leaves the end out unless it is later than the start', () => {
    const noEnd = lines(generateICalContent([race({ start_time: '09:30:00' })]));
    expect(noEnd).toContain('DTSTART;TZID=Europe/Brussels:20270501T093000');
    expect(noEnd.some((line) => line.startsWith('DTEND'))).toBe(false);

    const withEnd = lines(generateICalContent([race({ start_time: '09:30:00', end_time: '17:00:00' })]));
    expect(withEnd).toContain('DTEND;TZID=Europe/Brussels:20270501T170000');

    const nextDay = lines(generateICalContent([race({ start_time: '09:30:00', end_date: '2027-05-02' })]));
    expect(nextDay).toContain('DTEND;TZID=Europe/Brussels:20270502T093000');
  });

  it('makes a race without a start time an all-day event through its last day', () => {
    const content = lines(generateICalContent([race({ end_date: '2027-05-02' })]));
    expect(content).toContain('DTSTART;VALUE=DATE:20270501');
    expect(content).toContain('DTEND;VALUE=DATE:20270503');
  });

  it('uses Brussels time for a race with a start time', () => {
    const content = lines(generateICalContent([race({ start_time: '09:30:00' })]));
    expect(content).toContain('DTSTART;TZID=Europe/Brussels:20270501T093000');
  });
});
