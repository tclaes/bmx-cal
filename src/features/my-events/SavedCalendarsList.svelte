<script lang="ts">
  import { untrack } from 'svelte';
  import { CalendarService } from '@core/services';
  import { authStore } from '@core/stores';
  import type { SavedCalendar } from '@core/services';
  import Button from '@ui/Button.svelte';
  import { formatDate } from '@shared/utils';

  interface Props {
    refreshTrigger?: number;
    /** A load started; any load still running from an earlier click stops counting. */
    onloadstart?: () => void;
    /** The event ids of the calendar that was picked. */
    onload?: (eventIds: string[]) => void;
    onloaderror?: () => void;
  }

  let { refreshTrigger = 0, onloadstart, onload, onloaderror }: Props = $props();

  let calendars = $state<SavedCalendar[]>([]);
  let loading = $state(true);
  let deletingId = $state<string | null>(null);

  async function loadCalendars() {
    loading = true;
    try {
      calendars = await CalendarService.getUserCalendars();
    } catch (error) {
      console.warn('[calendars] Could not load the saved calendars.', error);
      calendars = [];
    } finally {
      loading = false;
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this saved calendar?')) return;
    deletingId = id;
    try {
      await CalendarService.deleteCalendar(id);
      calendars = calendars.filter(c => c.id !== id);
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

  // Reload whenever the page bumps refreshTrigger.
  $effect(() => {
    if (refreshTrigger >= 0) untrack(loadCalendars);
  });
</script>

{#if !loading && calendars.length > 0}
<div class="saved-list">
  <h3 class="section-title">Saved calendars</h3>

  <ul class="list">
    {#each calendars as cal (cal.id)}
      <li class="item">
        <div class="item-info">
          <span class="item-name">{cal.name}</span>
          <span class="item-meta">
            {cal.event_count ?? 0} event{(cal.event_count ?? 0) === 1 ? '' : 's'}
            &middot;
            saved {formatDate(cal.created_at)}
          </span>
        </div>
        <div class="item-actions">
          <Button variant="secondary" size="sm" onclick={() => handleLoad(cal.id)}>
            Load
          </Button>
          <Button
            variant="danger"
            size="sm"
            disabled={deletingId === cal.id}
            onclick={() => handleDelete(cal.id)}
          >
            {deletingId === cal.id ? '...' : 'Delete'}
          </Button>
        </div>
      </li>
    {/each}
  </ul>
</div>
{/if}

<style>
  .saved-list {
    margin-block-end: var(--spacing-xl);
    border-block-end: 1px solid var(--color-border);
    padding-block-end: var(--spacing-lg);
  }

  .section-title {
    margin: 0 0 var(--spacing-md);
    font-family: var(--font-family-heading);
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-bold);
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
  }

  .item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacing-md);
    padding: var(--spacing-sm) var(--spacing-md);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
    background-color: var(--color-bg-secondary);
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
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .item-meta {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
  }

  .item-actions {
    display: flex;
    gap: var(--spacing-sm);
    flex-shrink: 0;
  }
</style>
