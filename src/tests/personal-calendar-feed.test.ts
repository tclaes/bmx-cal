// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { FEED_LOCALES, FEED_TEXTS, feedTexts } from '../../supabase/functions/personal-calendar-feed/texts';

/** Runs the real personal-calendar-feed handler with Deno and Supabase's createClient stubbed. */

const { createClient, client, flagQuery, eventsQuery } = vi.hoisted(() => {
  const flagQuery = { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn() };
  const eventsQuery = { or: vi.fn(), order: vi.fn(), limit: vi.fn() };
  const client = { from: vi.fn(), rpc: vi.fn() };
  return { flagQuery, eventsQuery, client, createClient: vi.fn(() => client) };
});

vi.mock('@supabase/supabase-js', () => ({ createClient }));

type Handler = (req: Request) => Promise<Response>;

// Imported through a variable so the frontend type check doesn't follow it into Deno-only code
const FUNCTION_MODULE = '../../supabase/functions/personal-calendar-feed/index.ts';
const TOKEN = 'a'.repeat(40) + '-_Z';
const ENV: Record<string, string> = {
  SUPABASE_URL: 'https://project.supabase.co',
  SUPABASE_ANON_KEY: 'anon-key',
  SUPABASE_SERVICE_ROLE_KEY: 'service-role-key',
};

async function loadHandler(): Promise<Handler> {
  let handler: Handler | undefined;
  vi.stubGlobal('Deno', {
    env: { get: (key: string) => ENV[key] },
    serve: (h: Handler) => {
      handler = h;
    },
  });
  vi.resetModules();
  await import(/* @vite-ignore */ FUNCTION_MODULE);
  if (!handler) throw new Error('Deno.serve was not called');
  return handler;
}

const get = async (method = 'GET', token: string | null = TOKEN) => {
  const url = new URL('https://project.supabase.co/functions/v1/personal-calendar-feed');
  if (token !== null) url.searchParams.set('token', token);
  return (await loadHandler())(new Request(url, { method }));
};

const row = {
  id: 'race-1',
  title: 'Race',
  description: '',
  date: '2027-05-01',
  end_date: null,
  start_time: null,
  end_time: null,
  location: 'Zolder',
  status: 'upcoming',
  event_type_name: 'Belgian Cup',
  location_name: 'Track',
  location_address: 'Street 1',
  location_city: 'Zolder',
  location_postal_code: '3550',
  location_country: 'BE',
};

let locale: { data: string | null; error: unknown };

beforeEach(() => {
  for (const step of [flagQuery.select, flagQuery.eq]) step.mockReset().mockReturnValue(flagQuery);
  flagQuery.maybeSingle.mockReset().mockResolvedValue({ data: { enabled: true }, error: null });
  for (const step of [eventsQuery.or, eventsQuery.order]) step.mockReset().mockReturnValue(eventsQuery);
  eventsQuery.limit.mockReset().mockResolvedValue({ data: [row], error: null });
  locale = { data: 'nl', error: null };
  client.from.mockReset().mockReturnValue(flagQuery);
  client.rpc.mockReset().mockImplementation((fn: string) =>
    fn === 'personal_calendar_feed_locale' ? Promise.resolve(locale) : eventsQuery,
  );
  createClient.mockClear();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('personal-calendar-feed texts', () => {
  it('has every text, non-empty, for every language', () => {
    expect(Object.keys(FEED_TEXTS).sort()).toEqual([...FEED_LOCALES].sort());
    const keys = Object.keys(FEED_TEXTS.nl).sort();
    for (const lang of FEED_LOCALES) {
      expect(Object.keys(FEED_TEXTS[lang]).sort()).toEqual(keys);
      for (const value of Object.values(FEED_TEXTS[lang])) expect(value.trim()).not.toBe('');
    }
  });

  it('falls back to Dutch for an unexpected language', () => {
    expect(feedTexts('de')).toBe(FEED_TEXTS.nl);
  });
});

describe('personal-calendar-feed', () => {
  it('serves the selection as a private calendar', async () => {
    const res = await get();
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('text/calendar; charset=utf-8');
    expect(res.headers.get('Cache-Control')).toBe('private, max-age=900');
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
    const body = await res.text();
    expect(body).toContain('X-WR-CALNAME:BMX Kalender – Mijn wedstrijden');
    expect(body).toContain('SUMMARY:Race');
    expect(body).toContain('UID:race-1@bmx-events.local');
    expect(body).toContain('LOCATION:Track\\, Street 1\\, Zolder\\, 3550\\, BE');
    expect(body).toContain('Type: Belgian Cup');
  });

  it('reads with the anon key only, through the token functions', async () => {
    vi.useFakeTimers({ now: new Date('2027-06-15T12:00:00Z') });
    await get();
    expect(createClient).toHaveBeenCalledWith('https://project.supabase.co', 'anon-key');
    expect(client.from).toHaveBeenCalledWith('feature_flags');
    expect(flagQuery.eq).toHaveBeenCalledWith('key', 'personal_calendar_feed');
    expect(client.rpc).toHaveBeenCalledWith('personal_calendar_feed_locale', { p_token: TOKEN });
    expect(client.rpc).toHaveBeenCalledWith('personal_calendar_feed_events', { p_token: TOKEN, p_from: '2026-01-01' });
  });

  it.each([
    ['fr', 'BMX Kalender – Mes courses', 'SUMMARY:ANNULÉ : Race'],
    ['en', 'BMX Kalender – My races', 'SUMMARY:CANCELLED: Race'],
    ['nl', 'BMX Kalender – Mijn wedstrijden', 'SUMMARY:AFGELAST: Race'],
  ])('adds its text in the token\'s language (%s)', async (lang, name, summary) => {
    locale = { data: lang, error: null };
    eventsQuery.limit.mockResolvedValue({ data: [{ ...row, status: 'cancelled' }], error: null });
    const body = await (await get()).text();
    expect(body).toContain(`X-WR-CALNAME:${name}`);
    expect(body).toContain(summary);
  });

  it('serves a valid calendar without events for an empty selection', async () => {
    eventsQuery.limit.mockResolvedValue({ data: [], error: null });
    const res = await get();
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toContain('BEGIN:VCALENDAR');
    expect(body).not.toContain('BEGIN:VEVENT');
  });

  it('reads every page, so a long selection is never cut off', async () => {
    const full = Array.from({ length: 1000 }, (_, i) => ({ ...row, id: `a-${i}`, title: `First ${i}` }));
    eventsQuery.limit
      .mockResolvedValueOnce({ data: full, error: null })
      .mockResolvedValueOnce({ data: [{ ...row, id: 'last', title: 'Newest race' }], error: null });
    const body = await (await get()).text();
    expect(eventsQuery.limit).toHaveBeenCalledTimes(2);
    expect(eventsQuery.limit).toHaveBeenCalledWith(1000);
    expect(eventsQuery.or).toHaveBeenCalledTimes(1);
    expect(eventsQuery.or).toHaveBeenCalledWith('date.gt.2027-05-01,and(date.eq.2027-05-01,id.gt.a-999)');
    expect(eventsQuery.order).toHaveBeenNthCalledWith(1, 'date', { ascending: true });
    expect(eventsQuery.order).toHaveBeenNthCalledWith(2, 'id', { ascending: true });
    expect(body).toContain('SUMMARY:First 999');
    expect(body).toContain('SUMMARY:Newest race');
  });

  it('answers 404 without a calendar for an unknown or reset token', async () => {
    locale = { data: null, error: null };
    const res = await get();
    expect(res.status).toBe(404);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(await res.text()).not.toContain('VCALENDAR');
    expect(client.rpc).not.toHaveBeenCalledWith('personal_calendar_feed_events', expect.anything());
  });

  it.each([[null], ['short'], ['a'.repeat(42) + '!']])('answers 404 without reading for a malformed token (%s)', async (token) => {
    const res = await get('GET', token);
    expect(res.status).toBe(404);
    expect(createClient).not.toHaveBeenCalled();
  });

  it('answers 404 while the flag is off', async () => {
    flagQuery.maybeSingle.mockResolvedValue({ data: { enabled: false }, error: null });
    expect((await get()).status).toBe(404);
    expect(client.rpc).not.toHaveBeenCalled();
  });

  it('answers 404 when the flag cannot be read (fails closed)', async () => {
    flagQuery.maybeSingle.mockResolvedValue({ data: null, error: { message: 'down' } });
    expect((await get()).status).toBe(404);
    expect(client.rpc).not.toHaveBeenCalled();
  });

  it('answers a server error, not an empty calendar, when the events cannot be read', async () => {
    eventsQuery.limit.mockResolvedValue({ data: null, error: { message: 'down' } });
    const res = await get();
    expect(res.status).toBe(503);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(await res.text()).not.toContain('VCALENDAR');
  });

  it('answers a server error when a later page fails', async () => {
    const full = Array.from({ length: 1000 }, (_, i) => ({ ...row, id: `a-${i}` }));
    eventsQuery.limit
      .mockResolvedValueOnce({ data: full, error: null })
      .mockResolvedValueOnce({ data: null, error: { message: 'down' } });
    expect((await get()).status).toBe(503);
  });

  it('answers a server error when the token cannot be looked up', async () => {
    locale = { data: null, error: { message: 'down' } };
    expect((await get()).status).toBe(503);
  });

  it('answers HEAD without a body, and refuses other methods', async () => {
    const head = await get('HEAD');
    expect(head.status).toBe(200);
    expect(await head.text()).toBe('');

    const post = await get('POST');
    expect(post.status).toBe(405);
    expect(post.headers.get('Allow')).toBe('GET, HEAD, OPTIONS');
  });
});
