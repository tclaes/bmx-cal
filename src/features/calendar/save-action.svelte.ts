import { authStore } from '@core/stores';
import { get } from 'svelte/store';

interface SaveActionOptions {
  /** Whether this race is still the one the page has requested. */
  isCurrent: (eventId: string) => boolean;
  /** Adds the race to the selection or removes it. */
  toggle: (eventId: string) => Promise<unknown>;
  /** Translated text shown when the account rejects the change. */
  message: () => string;
}

/**
 * The detail page's save control. A save result only counts for the race that is still
 * requested, the account session it started in, and the latest save: the page is reused when
 * another race opens, and an older save can finish late (after the store's queue timeout).
 *
 * Call it during component setup: it subscribes to the auth store for the component's lifetime.
 */
export function createSaveAction({ isCurrent, toggle, message }: SaveActionOptions) {
  let error = $state('');
  let counter = 0;
  let previousUserId: string | null | undefined = undefined;

  const userId = () => get(authStore).user?.id ?? null;

  // Every account change starts a new session: pending saves from before it no longer count
  // and the error is cleared. A subscription (not an effect) sees every change, so signing out
  // and back in as the same user counts too.
  $effect(() =>
    authStore.subscribe((state) => {
      const current = state.user?.id ?? null;
      if (previousUserId !== undefined && previousUserId !== current) {
        counter++;
        error = '';
      }
      previousUserId = current;
    }),
  );

  async function save(eventId: string): Promise<void> {
    const attempt = ++counter;
    const owner = userId();
    const counts = () => attempt === counter && isCurrent(eventId) && owner === userId();
    try {
      await toggle(eventId);
      if (counts()) error = '';
    } catch (err) {
      console.warn('[selection] Could not update the saved state of this event.', err);
      if (counts()) error = message();
    }
  }

  return {
    get error() {
      return error;
    },
    save,
    /**
     * Clear the error, e.g. when another race opens. Pending saves no longer count, so a late
     * failure from before (A, then B, then A again) does not show on the race opened again.
     */
    reset() {
      counter++;
      error = '';
    },
  };
}
