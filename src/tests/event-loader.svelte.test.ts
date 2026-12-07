import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { EventWithDetails } from '@types';

const getEventById = vi.hoisted(() => vi.fn());
vi.mock('@core/services', async (orig) => {
  const actual = await orig<typeof import('@core/services')>();
  return { ...actual, EventsService: { getEventById } };
});

import { createEventLoader } from '../features/calendar/event-loader.svelte';

const ev = (id: string, title = `Race ${id}`) => ({ id, title }) as EventWithDetails;

/** A getEventById whose calls finish only when the test says so. */
function deferredService() {
  const calls: { id: string; resolve: (e: EventWithDetails | null) => void; reject: (e: Error) => void }[] = [];
  getEventById.mockImplementation(
    (id: string) =>
      new Promise((resolve, reject) => {
        calls.push({ id, resolve, reject });
      }),
  );
  return calls;
}

beforeEach(() => {
  getEventById.mockReset();
});

describe('createEventLoader', () => {
  it('shows a race from the loaded list without calling the service', async () => {
    const loader = createEventLoader({ findCached: (id) => (id === 'A' ? ev('A') : undefined) });
    await loader.load('A');
    expect(loader.event?.id).toBe('A');
    expect(loader.loading).toBe(false);
    expect(loader.requestedId).toBe('A');
    expect(getEventById).not.toHaveBeenCalled();
  });

  it('falls back to the service and reports not found as no race', async () => {
    getEventById.mockResolvedValueOnce(ev('A')).mockResolvedValueOnce(null);
    const loader = createEventLoader({ findCached: () => undefined });

    const first = loader.load('A');
    expect(loader.loading).toBe(true);
    await first;
    expect(loader.event?.id).toBe('A');

    await loader.load('missing');
    expect(loader.event).toBeNull();
    expect(loader.error).toBe('');
    expect(loader.loading).toBe(false);
  });

  it('reports a failed load', async () => {
    getEventById.mockRejectedValue(new Error('offline'));
    const loader = createEventLoader({ findCached: () => undefined });
    await loader.load('A');
    expect(loader.event).toBeNull();
    expect(loader.error).not.toBe('');
  });

  it('keeps the latest race when an earlier request finishes last (A, B)', async () => {
    const calls = deferredService();
    const loader = createEventLoader({ findCached: () => undefined });

    const a = loader.load('A');
    const b = loader.load('B');
    calls[1].resolve(ev('B'));
    await b;
    calls[0].resolve(ev('A'));
    await a;

    expect(loader.event?.id).toBe('B');
    expect(loader.loading).toBe(false);
    expect(loader.requestedId).toBe('B');
  });

  it('keeps the latest request for a race when an older one fails last (A, B, A)', async () => {
    const calls = deferredService();
    const loader = createEventLoader({ findCached: () => undefined });

    const a1 = loader.load('A');
    const b = loader.load('B');
    const a2 = loader.load('A');
    calls[2].resolve(ev('A', 'Fresh A'));
    await a2;
    calls[1].resolve(ev('B'));
    calls[0].reject(new Error('stale'));
    await Promise.all([a1, b]);

    expect(loader.event?.title).toBe('Fresh A');
    expect(loader.error).toBe('');
  });

  it('reloads the shown race and tells the caller', async () => {
    const onreloaded = vi.fn(async () => {});
    const loader = createEventLoader({ findCached: () => ev('A', 'Old'), onreloaded });
    await loader.load('A');

    getEventById.mockResolvedValue(ev('A', 'Edited'));
    await loader.reload();
    expect(loader.event?.title).toBe('Edited');
    expect(onreloaded).toHaveBeenCalledOnce();
  });

  it('drops a reload result when another race was requested meanwhile', async () => {
    const onreloaded = vi.fn(async () => {});
    const loader = createEventLoader({
      findCached: (id) => (id === 'A' ? ev('A') : id === 'B' ? ev('B') : undefined),
      onreloaded,
    });
    await loader.load('A');

    const calls = deferredService();
    const reload = loader.reload();
    await loader.load('B');
    calls[0].resolve(ev('A', 'Late A'));
    await reload;

    expect(loader.event?.id).toBe('B');
    expect(onreloaded).not.toHaveBeenCalled();
  });

  it('drops a late reload failure when another race was requested meanwhile', async () => {
    const loader = createEventLoader({ findCached: (id) => ev(id) });
    await loader.load('A');

    const calls = deferredService();
    const reload = loader.reload();
    await loader.load('B');
    calls[0].reject(new Error('late'));
    await reload;

    expect(loader.event?.id).toBe('B');
    expect(loader.error).toBe('');
  });

  it('reports a failed reload', async () => {
    const loader = createEventLoader({ findCached: () => ev('A') });
    await loader.load('A');
    getEventById.mockRejectedValue(new Error('offline'));
    await loader.reload();
    expect(loader.error).not.toBe('');
  });
});
