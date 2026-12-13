import { describe, it, expect, afterEach } from 'vitest';
import { yearOf, allMonthsLong, allWeekdays } from '@shared/utils';
import { locale } from '../i18n';

describe('yearOf', () => {
  const originalTz = process.env.TZ;
  afterEach(() => {
    // Assigning undefined would store the string "undefined", so unset it instead.
    if (originalTz === undefined) delete process.env.TZ;
    else process.env.TZ = originalTz;
  });

  it('reads the year from a date', () => {
    expect(yearOf('2026-07-15')).toBe(2026);
  });

  it('reads the year from a date-time', () => {
    expect(yearOf('2025-12-31T23:30:00Z')).toBe(2025);
  });

  it('does not depend on the time zone', () => {
    process.env.TZ = 'America/New_York';
    expect(yearOf('2026-01-01')).toBe(2026);
  });

  it('reads the written year from a date-time whose offset crosses a year boundary', () => {
    // 2026-01-01T01:30Z in UTC, but the written year is 2025.
    expect(yearOf('2025-12-31T23:30:00-02:00')).toBe(2025);
    expect(yearOf('2026-03-29T10:00:00.000+0200')).toBe(2026);
  });

  it('accepts a leap second', () => {
    expect(yearOf('2016-12-31T23:59:60Z')).toBe(2016);
  });

  it('reads years 0000-0099 as written', () => {
    expect(yearOf('0000-01-01')).toBe(0);
    expect(yearOf('0099-12-31')).toBe(99);
  });

  it.each([
    '01/01/2026', '', '2026-1-01', '2026-01-01junk', '2026-01-01T', '2026-13-01', '2026-02-30', '2025-02-29',
    '2026-01-01T25:00', '2026-01-01T10:60', '2026-01-01T10:00:61', '2026-01-01T10:00+99:99', '2026-01-01T10:00+02:60',
  ])(
    'rejects %j',
    (value) => {
      expect(() => yearOf(value)).toThrow('not an ISO date');
    },
  );

  it('accepts a leap day', () => {
    expect(yearOf('2028-02-29')).toBe(2028);
  });
});

describe('allMonthsLong and allWeekdays', () => {
  afterEach(() => locale.setLocale('en'));

  it('lists every month and weekday in the current locale', () => {
    locale.setLocale('en');
    expect(allMonthsLong()).toEqual([
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ]);
    expect(allWeekdays()).toEqual(['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']);
  });

  it('follows the locale', () => {
    locale.setLocale('fr');
    expect(allMonthsLong()).toContain('février');
    expect(allWeekdays()).toContain('mercredi');
    locale.setLocale('nl');
    expect(allMonthsLong()).toContain('september');
    expect(allWeekdays()).toContain('woensdag');
  });
});
