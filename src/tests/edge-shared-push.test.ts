import { describe, it, expect } from 'vitest';
import {
  getDaysLabel,
  isGoneSubscription,
  parseScheduledTestOptions,
  pushFailureReason,
  pushStatusCode,
  targetDates,
} from '../../supabase/functions/_shared/push';

const USER = '0b6a3f4e-1c2d-4e5f-8a9b-0c1d2e3f4a5b';

/** Shaped like web-push's WebPushError: the status lives on statusCode, not in the message. */
function webPushError(statusCode: number, body = '') {
  return Object.assign(new Error('Received unexpected response code'), { statusCode, body });
}

describe('pushStatusCode', () => {
  it('reads the status from statusCode', () => {
    expect(pushStatusCode(webPushError(410))).toBe(410);
  });

  it('is null when no push service answered', () => {
    expect(pushStatusCode(new Error('getaddrinfo ENOTFOUND'))).toBeNull();
    expect(pushStatusCode('boom')).toBeNull();
  });
});

describe('isGoneSubscription', () => {
  it('treats 404 and 410 as gone', () => {
    expect(isGoneSubscription(404)).toBe(true);
    expect(isGoneSubscription(410)).toBe(true);
  });

  it('keeps the subscription on other failures', () => {
    expect(isGoneSubscription(403)).toBe(false);
    expect(isGoneSubscription(429)).toBe(false);
    expect(isGoneSubscription(null)).toBe(false);
  });
});

describe('pushFailureReason', () => {
  it('prefers the push service body', () => {
    expect(pushFailureReason(webPushError(403, 'the key in the authorization header does not correspond'))).toBe(
      'the key in the authorization header does not correspond',
    );
  });

  it('falls back to the error message', () => {
    expect(pushFailureReason(webPushError(500))).toBe('Received unexpected response code');
  });
});

describe('targetDates', () => {
  it('adds the days in UTC', () => {
    expect(targetDates(new Date('2026-12-31T17:00:00Z'), [7, 1])).toEqual(['2027-01-07', '2027-01-01']);
  });
});

describe('getDaysLabel', () => {
  it('says 1 dag for tomorrow, also late in the evening', () => {
    expect(getDaysLabel('2026-12-17', new Date('2026-12-16T18:00:00Z'))).toBe('1 dag');
    expect(getDaysLabel('2026-12-17', new Date('2026-12-16T12:00:00Z'))).toBe('1 dag');
  });

  it('counts days further out', () => {
    expect(getDaysLabel('2026-12-23', new Date('2026-12-16T12:00:00Z'))).toBe('7 dagen');
  });
});

describe('parseScheduledTestOptions', () => {
  it('returns no options for a normal run', () => {
    expect(parseScheduledTestOptions({ daysBefore: [7, 1] })).toEqual({ asOf: null, onlyUserId: null });
  });

  it('accepts a replayed date for one user', () => {
    const options = parseScheduledTestOptions({ asOf: '2026-03-14', onlyUserId: USER });
    expect(options).toEqual({ asOf: new Date('2026-03-14T12:00:00Z'), onlyUserId: USER });
  });

  it('accepts one user without a date', () => {
    expect(parseScheduledTestOptions({ onlyUserId: USER })).toEqual({ asOf: null, onlyUserId: USER });
  });

  it('refuses a replayed date for everyone', () => {
    expect(parseScheduledTestOptions({ asOf: '2026-03-14' })).toEqual({ error: 'asOf needs onlyUserId' });
  });

  it('refuses malformed input', () => {
    expect(parseScheduledTestOptions({ asOf: '14/03/2026', onlyUserId: USER })).toHaveProperty('error');
    expect(parseScheduledTestOptions({ asOf: null, onlyUserId: USER })).toHaveProperty('error');
    expect(parseScheduledTestOptions({ onlyUserId: 'tom' })).toHaveProperty('error');
  });
});
