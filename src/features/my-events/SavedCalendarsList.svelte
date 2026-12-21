<script lang="ts">
  import { untrack } from 'svelte';
  import { CalendarService } from '@core/services';
  import { authStore } from '@core/stores';
  import type { SavedCalendar } from '@core/services';
  import { Button, LoadingStatus } from '@ui';
  import SavedCalendarsSkeleton from './SavedCalendarsSkeleton.svelte';
  import { formatDate } from '@shared/utils';
  import { t, interpolate } from '../../i18n';

  interface Props {
    refreshTrigger?: number;
    /** The account is still being checked: show the placeholder, read nothing yet. */
    pending?: boolean;
    /** A load started; any load still running from an earlier click stops counting. */
    onloadstart?: () => void;
    /** The event ids of the calendar that was picked. */
    onload?: (eventIds: string[]) => void;
    onloaderror?: () => void;
  }

  let { refreshTrigger = 0, pending = false, onloadstart, onload, onloaderror }: Props = $props();

  // null until the first read succeeded. A later read (after a save or delete) keeps the list
  // on screen while it runs, and when it fails.
  let calendars = $state<SavedCalendar[] | null>(null);
  let loadFailed = $state(false);
  let loading = $derived(pending || (calendars === null && !loadFailed));
  let deletingId = $state<string | null>(null);

  // Calendars deleted on this page, per account: a reload that started before a delete must not
  // bring one back.
  const deletedKeys = new Set<string>();
  const deletedKey = (owner: string | null, id: string) => `${owner}:${id}`;
  // Reads apply in start order: an older read that finishes after a newer one is dropped.
  let latestRead = 0;

  async function loadCalendars() {
    const read = ++latestRead;
    // A list read for one account never shows under another (a switch in another tab).
    const owner = $authStore.user?.id ?? null;
    const current = () => read === latestRead && owner === ($authStore.user?.id ?? null);
    try {
      const result = await CalendarService.getUserCalendars();
      if (!current()) return;
      calendars = result.filter(c => !deletedKeys.has(deletedKey(owner, c.id)));
      loadFailed = false;
    } catch (error) {
      if (!current()) return;
      console.warn('[calendars] Could not load the saved calendars.', error);
      if (calendars === null) loadFailed = true;
    }
  }

  let metaText = $derived((calendar: SavedCalendar): string => {
    const count = calendar.event_count ?? 0;
    const date = formatDate(calendar.created_at);
    const labels = $t.myEvents.savedCalendars;
    return interpolate(count === 1 ? labels.metaOne : labels.meta, { count, date });
  });

  async function handleDelete(id: string) {
    if (!confirm('Delete this saved calendar?')) return;
    deletingId = id;
    try {
      const owner = $authStore.user?.id ?? null;
      await CalendarService.deleteCalendar(id);
      deletedKeys.add(deletedKey(owner, id));
      calendars = calendars?.filter(c => c.id !== id) ?? null;
    } finally {
      deletingId = null;
    }
  }

  // Loads apply in click order: a slow read that finishes after a newer load was started is
  // dropped, so it can never overwrite the calendar the user picked last.
  let latestLoad = 0;

  async function handleLoad(id: string) {
    const load = ++latestLoad;
    // Tell the page right away, so a load still running from an earlier click stops counting.
    onloadstart?.();
    // A read that finishes after a sign-in or sign-out belongs to the previous account: drop it.
    const owner = $authStore.user?.id ?? null;
    const sameAccount = () => owner === ($authStore.user?.id ?? null) && load === latestLoad;
    let eventIds: string[];
    try {
      eventIds = await CalendarService.getCalendarEventIds(id);
    } catch (error) {
      // Reading the saved calendar failed before anything changed; the page shows why.
      console.warn('[calendars] Could not read the saved calendar.', error);
      if (sameAccount()) onloaderror?.();
      return;
    }
    if (sameAccount()) onload?.(eventIds);
  }

  // Load once the account is known, and again whenever the page bumps refreshTrigger.
  $effect(() => {
    if (!pending && refreshTrigger >= 0) untrack(loadCalendars);
  });
</script>

<section class="saved-list" aria-labelledby="saved-calendars-title">
  <h3 class="section-title" id="saved-calendars-title">{$t.myEvents.savedCalendars.title}</h3>

  <LoadingStatus {loading} label={$t.common.loading} />
  {#if loading}
    <SavedCalendarsSkeleton />
  {:else if loadFailed}
    <p class="message">{$t.myEvents.savedCalendars.loadFailed}</p>
  {:else if !calendars?.length}
    <p class="message">{$t.myEvents.savedCalendars.empty}</p>
  {:else}
    <ul class="list">
      {#each calendars as cal (cal.id)}
        <li class="item">
          <div class="item-info">
            <span class="item-name">{cal.name}</span>
            <span class="item-meta">{metaText(cal)}</span>
          </div>
          <div class="item-actions">
            <Button variant="secondary" size="sm" onclick={() => handleLoad(cal.id)}>
              {$t.myEvents.savedCalendars.load}
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={deletingId === cal.id}
              onclick={() => handleDelete(cal.id)}
            >
              {deletingId === cal.id ? '...' : $t.myEvents.savedCalendars.delete}
            </Button>
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .saved-list {
    border-block-end: 1px solid var(--color-border);
    margin-block-end: var(--spacing-xl);
    padding-block-end: var(--spacing-lg);
  }

  .section-title {
    color: var(--color-text-muted);
    font-family: var(--font-family-heading);
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-bold);
    letter-spacing: 0.2em;
    margin: 0 0 var(--spacing-md);
    text-transform: uppercase;
  }

  .list {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .item {
    align-items: center;
    background-color: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
    display: flex;
    gap: var(--spacing-md);
    justify-content: space-between;
    padding: var(--spacing-sm) var(--spacing-md);
    transition: border-color var(--transition-base);
  }

  .item:hover {
    border-color: var(--color-primary);
  }

  .item-info {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xxs);
    min-inline-size: 0;
  }

  .item-name {
    color: var(--color-text-primary);
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-semibold);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .item-meta {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
  }

  .message {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin: 0;
  }

  .item-actions {
    display: flex;
    flex-shrink: 0;
    gap: var(--spacing-sm);
  }
</style>
