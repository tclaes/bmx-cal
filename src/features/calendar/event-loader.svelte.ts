import { EventsService } from '@core/services';
import { toUserMessage } from '@shared/utils';
import type { EventWithDetails } from '@types';

interface EventLoaderOptions {
  /** The race from the already loaded list, if it is there. */
  findCached: (eventId: string) => EventWithDetails | undefined;
  /** Called after reload() fetched fresh data, e.g. to refresh the list in the store. */
  onreloaded?: () => Promise<void>;
}

/**
 * Loads the race the detail page shows. Every load gets its own number, so a slow earlier
 * request, even one for the same race (A, then B, then A again), never replaces the result of
 * the latest request.
 */
export function createEventLoader({ findCached, onreloaded }: EventLoaderOptions) {
  let event = $state<EventWithDetails | null>(null);
  let loading = $state(true);
  let error = $state('');
  let requestedId = '';
  let attempts = 0;

  async function load(eventId: string): Promise<void> {
    const attempt = ++attempts;
    requestedId = eventId;
    error = '';
    const cached = findCached(eventId);
    if (cached) {
      event = cached;
      loading = false;
      return;
    }
    loading = true;
    try {
      const loaded = await EventsService.getEventById(eventId);
      if (attempt !== attempts) return;
      event = loaded;
    } catch (err) {
      if (attempt !== attempts) return;
      event = null;
      error = toUserMessage(err, 'Failed to load event');
    } finally {
      if (attempt === attempts) loading = false;
    }
  }

  /**
   * Fetch the shown race again, e.g. after it was edited. When another race was requested
   * while the reload ran, its result is dropped so it never replaces the newer race.
   */
  async function reload(): Promise<void> {
    if (!event) return;
    const attempt = attempts;
    try {
      const reloaded = await EventsService.getEventById(event.id);
      if (attempt !== attempts) return;
      event = reloaded;
      await onreloaded?.();
    } catch (err) {
      if (attempt !== attempts) return;
      error = toUserMessage(err, 'Failed to reload event');
    }
  }

  return {
    get event() {
      return event;
    },
    get loading() {
      return loading;
    },
    get error() {
      return error;
    },
    /** The race asked for last, which may still be loading while the previous one is shown. */
    get requestedId() {
      return requestedId;
    },
    load,
    reload,
  };
}
