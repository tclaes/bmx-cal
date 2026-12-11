// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

/** Runs the real calendar-feed handler with Deno and Supabase's createClient stubbed. */

const { createClient, query } = vi.hoisted(() => {
  const query = {
    from: vi.fn(),
    select: vi.fn(),
    is: vi.fn(),
    gte: vi.fn(),
    or: vi.fn(),
    order: vi.fn(),
    limit: vi.fn(),
  };
  return { query, createClient: vi.fn(() => query) };
});

vi.mock('@supabase/supabase-js', () => ({ createClient }));

type Handler = (req: Request) => Promise<Response>;

// Imported through a variable so the frontend type check doesn't follow it into Deno-only code
const FUNCTION_MODULE = '../../supabase/functions/calendar-feed/index.ts';
const FUNCTION_URL = 'https://project.supabase.co/functions/v1/calendar-feed';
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

const get = async (method = 'GET') => (await loadHandler())(new Request(FUNCTION_URL, { method }));

const race = { id: 'race-1', title: 'Race', date: '2027-05-01', status: 'upcoming' };

beforeEach(() => {
  for (const step of [query.from, query.select, query.is, query.gte, query.or, query.order]) step.mockReset().mockReturnValue(query);
  query.limit.mockReset().mockResolvedValue({ data: [race], error: null });
  createClient.mockClear();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('calendar-feed', () => {
  it('serves a calendar that apps may cache for an hour', async () => {
    const res = await get();
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('text/calendar; charset=utf-8');
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=3600');
    const body = await res.text();
    expect(body).toContain('X-WR-CALNAME:BMX Kalender');
    expect(body).toContain('SUMMARY:Race');
  });

  it('reads public events with the anon key only', async () => {
    await get();
    expect(createClient).toHaveBeenCalledWith('https://project.supabase.co', 'anon-key');
    expect(query.from).toHaveBeenCalledWith('events');
    expect(query.is).toHaveBeenCalledWith('team_id', null);
  });

  it.each([
    ['2027-06-15T12:00:00Z', '2026-01-01'],
    // Already new year in Brussels, still the old one in UTC.
    ['2026-12-31T23:30:00Z', '2026-01-01'],
    ['2026-12-31T22:30:00Z', '2025-01-01'],
  ])('starts at 1 January of the previous year (%s)', async (now, from) => {
    vi.useFakeTimers({ now: new Date(now) });
    await get();
    expect(query.gte).toHaveBeenCalledWith('date', from);
  });

  it('reads every page, so a long calendar is never cut off', async () => {
    const full = Array.from({ length: 1000 }, (_, i) => ({ ...race, id: `a-${i}`, title: `First ${i}` }));
    query.limit
      .mockResolvedValueOnce({ data: full, error: null })
      .mockResolvedValueOnce({ data: [{ ...race, id: 'last', title: 'Newest race' }], error: null });
    const body = await (await get()).text();
    expect(query.limit).toHaveBeenCalledTimes(2);
    expect(query.limit).toHaveBeenCalledWith(1000);
    // Only the second page continues after the last race of the first one.
    expect(query.or).toHaveBeenCalledTimes(1);
    expect(query.or).toHaveBeenCalledWith('date.gt.2027-05-01,and(date.eq.2027-05-01,id.gt.a-999)');
    expect(body).toContain('SUMMARY:First 999');
    expect(body).toContain('SUMMARY:Newest race');
  });

  it('orders by date and then id, so equal dates keep a fixed order', async () => {
    await get();
    expect(query.order).toHaveBeenNthCalledWith(1, 'date', { ascending: true });
    expect(query.order).toHaveBeenNthCalledWith(2, 'id', { ascending: true });
    expect(query.or).not.toHaveBeenCalled();
  });

  it('answers a server error when a later page fails', async () => {
    const full = Array.from({ length: 1000 }, (_, i) => ({ ...race, id: `a-${i}` }));
    query.limit
      .mockResolvedValueOnce({ data: full, error: null })
      .mockResolvedValueOnce({ data: null, error: { message: 'down' } });
    expect((await get()).status).toBe(503);
  });

  it('marks a cancelled race in its title', async () => {
    query.limit.mockResolvedValue({ data: [{ ...race, status: 'cancelled' }], error: null });
    expect(await (await get()).text()).toContain('SUMMARY:AFGELAST: Race');
  });

  it('answers a server error, not an empty calendar, when the query fails', async () => {
    query.limit.mockResolvedValue({ data: null, error: { message: 'down' } });
    const res = await get();
    expect(res.status).toBe(503);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(await res.text()).not.toContain('VCALENDAR');
  });

  it('answers HEAD without a body, and refuses other methods', async () => {
    const head = await get('HEAD');
    expect(head.status).toBe(200);
    expect(await head.text()).toBe('');

    const post = await get('POST');
    expect(post.status).toBe(405);
  });

  it('answers a preflight', async () => {
    const res = await get('OPTIONS');
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Methods')).toBe('GET, HEAD, OPTIONS');
  });
});
