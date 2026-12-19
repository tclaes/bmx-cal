<script lang="ts">
  import { onMount } from 'svelte';
  import { selectedEventIds, loadUserSelections, toggleEventSelection, selectedCount, selectEventsByType, deselectEventsByType, replaceSelection } from '@core/stores';
  import { EventsService, AuthService } from '@core/services';
  import { generateICalContent, downloadICalFile, getRaceView, isPlainLeftClick, cityName } from '@shared/utils';
  import { RaceRow, TypeChip, Alert, LoadingStatus, Skeleton } from '@ui';
  import { goto } from '$app/navigation';
  import RaceRowSkeleton from './RaceRowSkeleton.svelte';
  import { authStore, featureEnabled } from '@core/stores';

  import SaveCalendarModal from './SaveCalendarModal.svelte';
  import SavedCalendarsList from './SavedCalendarsList.svelte';
  import SelectionBar from './SelectionBar.svelte';
  import SubscribeMyCalendar from './SubscribeMyCalendar.svelte';
  import type { EventWithDetails, EventType } from '../../types';
  import { t } from '../../i18n';

  let events = $state<EventWithDetails[]>([]);
  let loading = $state(true);
  let error = $state('');
  let exporting = $state(false);
  let showSaveModal = $state(false);
  let savedCalendarsRefresh = $state(0);

  function isTypeFullySelected(ids: string[], selected: Set<string>): boolean {
    return ids.length > 0 && ids.every(id => selected.has(id));
  }

  function isTypePartiallySelected(ids: string[], selected: Set<string>): boolean {
    return ids.some(id => selected.has(id)) && !isTypeFullySelected(ids, selected);
  }

  // A selection change the account rejects is shown above the list, which stays visible.
  // The message belongs to the change that failed (`failedKey`): only a later success of that
  // same change clears it, so another change succeeding never hides a failure that still stands.
  let selectionError = $state('');
  let failedKey = $state<string | null>(null);

  function showSelectionResult(key: string, message: string) {
    if (message) {
      selectionError = message;
      failedKey = key;
    } else if (key === failedKey) {
      selectionError = '';
      failedKey = null;
    }
  }

  // A result only counts for the account the change started for: after a sign-in or sign-out
  // the message is reset, and a late result from the previous account is ignored.
  // Each change key remembers its latest run, so an older run of the same change that
  // finishes late (possible after the store's queue timeout) never overrides a newer one.
  const latestRun = new Map<string, number>();
  let runCounter = 0;

  async function runSelectionWrite(key: string, write: () => Promise<unknown>, failMessage: string) {
    const run = ++runCounter;
    latestRun.set(key, run);
    const owner = $authStore.user?.id ?? null;
    const counts = () => owner === ($authStore.user?.id ?? null) && latestRun.get(key) === run;
    try {
      await write();
      if (counts()) showSelectionResult(key, '');
    } catch (error) {
      console.warn('[selection] Could not save the selection change.', error);
      if (counts()) showSelectionResult(key, failMessage);
    }
  }

  let previousUserId: string | null | undefined = undefined;

  function handleTypeToggle(ids: string[]) {
    const fully = isTypeFullySelected(ids, $selectedEventIds);
    return runSelectionWrite(
      `type:${ids.join(',')}`,
      () => (fully ? deselectEventsByType(ids) : selectEventsByType(ids)),
      $t.calendar.selectionUpdateFailed,
    );
  }

  onMount(async () => {
    try {
      events = await EventsService.getAllEvents();
      await loadUserSelections();
    } catch (e) {
      error = e instanceof Error ? e.message : $t.myEvents.failedToLoad;
    } finally {
      loading = false;
    }
  });

  function openDetail(e: MouseEvent, href: string) {
    if (!isPlainLeftClick(e)) return;
    e.preventDefault();
    goto(href);
  }

  function handleToggle(eventId: string) {
    return runSelectionWrite(`race:${eventId}`, () => toggleEventSelection(eventId), $t.calendar.selectionUpdateFailed);
  }

  function handleSaveCalendar() {
    if ($selectedCount === 0) {
      error = $t.myEvents.selectAtLeastOneSave;
      return;
    }
    showSaveModal = true;
  }

  // A saved-calendar load counts from the click, not from when its read returns: starting a new
  // load makes any earlier load's pending result stale, so it can neither clear nor show a message.
  function markLoadStarted() {
    latestRun.set('load-calendar', ++runCounter);
  }

  function handleLoadCalendar(eventIds: string[]) {
    // All-or-nothing: on failure the current selection is kept.
    return runSelectionWrite('load-calendar', () => replaceSelection(eventIds), $t.myEvents.loadCalendarFailed);
  }

  function exportToCalendar() {
    if (!isLoggedIn) return;
    if ($selectedCount === 0) {
      error = $t.myEvents.selectAtLeastOne;
      return;
    }

    exporting = true;
    try {
      const selectedEvents = events
        .filter(e => $selectedEventIds.has(e.id))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      const content = generateICalContent(selectedEvents);
      downloadICalFile(content, 'bmx-events.ics');
      error = '';
    } catch (e) {
      error = e instanceof Error ? e.message : $t.myEvents.exportFailed;
    } finally {
      exporting = false;
    }
  }
  // Deadline notifications are set on the profile page; a short hint points there.
  const notificationsFlag = featureEnabled('notifications');
  let isLoggedIn = $derived(!!$authStore.user);
  // While the account is still being checked, a stored session shows the saved calendars section
  // (placeholder only, no actions) right away, so it does not push the races down when the check ends.
  const storedSession = AuthService.hasStoredSession();
  let showSavedCalendars = $derived(isLoggedIn || ($authStore.loading && storedSession));
  let showNotifHint = $derived($notificationsFlag && isLoggedIn);
  const personalFeedFlag = featureEnabled('personal_calendar_feed');
  let showPersonalFeed = $derived($personalFeedFlag && isLoggedIn);
  let sortedEvents = $derived([...events]
    .filter(e => new Date(e.date) >= new Date(new Date().toDateString()))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
  let eventTypes = $derived((() => {
    const map = new Map<string, { type: EventType; ids: string[] }>();
    for (const event of events) {
      if (event.event_type) {
        const key = event.event_type.id;
        if (!map.has(key)) {
          map.set(key, { type: event.event_type, ids: [] });
        }
        map.get(key)!.ids.push(event.id);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.type.name.localeCompare(b.type.name));
  })());
  $effect(() => {
    const currentUserId = $authStore.user?.id ?? null;
    if (previousUserId !== undefined && previousUserId !== currentUserId) {
      selectionError = '';
      failedKey = null;
    }
    previousUserId = currentUserId;
  });
</script>

<div class="my-events-page">
  <div class="header">
    <h1>{$t.myEvents.title}</h1>
    <p class="subtitle">{$t.myEvents.subtitle}</p>
  </div>

  <SelectionBar
    {isLoggedIn}
    {exporting}
    onexport={exportToCalendar}
    onsave={handleSaveCalendar}
    onerror={(message) => showSelectionResult('selection-bar', message)}
  />

  {#if showPersonalFeed}
    <div class="personal-feed"><SubscribeMyCalendar /></div>
  {/if}

  {#if selectionError}
    <div class="selection-error">
      <Alert type="danger" message={selectionError} />
    </div>
  {/if}

  {#if showSavedCalendars}
    <SavedCalendarsList
      pending={!isLoggedIn}
      refreshTrigger={savedCalendarsRefresh}
      onloadstart={markLoadStarted}
      onload={handleLoadCalendar}
      onloaderror={() => showSelectionResult('load-calendar', $t.myEvents.loadCalendarFailed)}
    />
  {/if}

  {#if showNotifHint}
    <p class="notif-hint">
      {$t.myEvents.notifHint}
      <a href="/profile" onclick={(e) => openDetail(e, '/profile')}>{$t.myEvents.notifHintLink}</a>
    </p>
  {/if}

  <LoadingStatus {loading} label={$t.common.loading} />
  {#if loading}
    <!-- The type chips and rows take the place they will have once loaded. -->
    <div class="type-selector" aria-hidden="true">
      <span class="type-selector-label">{$t.myEvents.selectByType}</span>
      <div class="type-buttons">
        {#each ['6rem', '7rem', '5rem'] as width, index (index)}
          <Skeleton shape="block" {width} height="var(--touch-target-min)" />
        {/each}
      </div>
    </div>
    <div class="timeline" aria-busy="true">
      {#each ['70%', '55%', '80%', '60%'] as titleWidth, index (index)}
        <RaceRowSkeleton {titleWidth} />
      {/each}
    </div>
  {:else if error}
    <div class="error-container">
      <p class="error">{error}</p>
    </div>
  {:else}
    {#if eventTypes.length > 0}
      <div class="type-selector" role="group" aria-label={$t.myEvents.selectByType}>
        <span class="type-selector-label">{$t.myEvents.selectByType}</span>
        <div class="type-buttons">
          {#each eventTypes as { type, ids } (type.id)}
            {@const fully = isTypeFullySelected(ids, $selectedEventIds)}
            {@const partial = isTypePartiallySelected(ids, $selectedEventIds)}
            <TypeChip
              type={type.name}
              eventType={type}
              count={ids.length}
              state={fully ? 'on' : partial ? 'partial' : 'off'}
              title="{fully ? $t.myEvents.deselectAll : $t.myEvents.selectAll} {type.name} ({ids.length})"
              onclick={() => handleTypeToggle(ids)}
            />
          {/each}
        </div>
      </div>
    {/if}

    <div class="timeline">
      {#each sortedEvents as event (event.id)}
        {@const view = getRaceView(event, $t, $cityName)}
        {@const selected = $selectedEventIds.has(event.id)}
        <RaceRow
          {event}
          {view}
          saved={selected}
          saveLabel={selected ? $t.calendar.saved : $t.calendar.save}
          registerLabel={$t.calendar.registerAction}
          onclick={(e) => openDetail(e, view.href)}
          onsave={() => handleToggle(event.id)}
        />
      {/each}
    </div>
  {/if}
</div>

<SaveCalendarModal
  open={showSaveModal}
  selectedEventIds={Array.from($selectedEventIds)}
  onsaved={() => { showSaveModal = false; savedCalendarsRefresh += 1; }}
  onclose={() => { showSaveModal = false; }}
/>

<style>
  .my-events-page {
    margin: 0 auto;
    max-width: 800px;
    padding: var(--spacing-xl) var(--spacing-md);
  }

  .header {
    margin-block-end: var(--spacing-lg);
  }

  h1 {
    color: var(--color-text-primary);
    font-family: var(--font-family-heading);
    font-size: var(--font-size-4xl);
    font-weight: var(--font-weight-bold);
    margin: 0 0 var(--spacing-xs);
  }

  .subtitle {
    color: var(--color-text-secondary);
    margin: 0;
  }

  .personal-feed,
  .selection-error {
    margin-block-end: var(--spacing-lg);
  }

  .error-container {
    background: var(--color-bg-primary);
    border: 2px solid var(--color-danger);
    border-radius: var(--border-radius-md);
    padding: var(--spacing-md);
  }

  .error {
    color: var(--color-danger);
    margin: 0;
    text-align: center;
  }

  .type-selector {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-sm-plus);
    margin-bottom: var(--spacing-md);
  }

  .type-selector-label {
    color: var(--color-text-secondary);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .type-buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-xs);
  }

  .timeline {
    display: flex;
    flex-direction: column;
  }

  .notif-hint {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin: 0 0 var(--spacing-lg);
  }

  .notif-hint a {
    color: var(--color-primary);
  }

  @media (max-width: 640px) {
    .type-selector {
      align-items: flex-start;
      flex-direction: column;
    }
  }
</style>
