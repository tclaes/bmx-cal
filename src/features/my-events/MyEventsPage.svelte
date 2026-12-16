<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { selectedEventIds, loadUserSelections, toggleEventSelection, selectedCount, selectEventsByType, deselectEventsByType, replaceSelection } from '@core/stores';
  import { EventsService } from '@core/services';
  import { generateICalContent, downloadICalFile, getRaceView, isPlainLeftClick, cityName } from '@shared/utils';
  import Button from '@ui/Button.svelte';
  import { RaceRow, TypeChip, Alert } from '@ui';
  import { navigate } from '../../router';
  import LoadingSpinner from '@ui/LoadingSpinner.svelte';
  import { authStore, featureEnabled } from '@core/stores';

  import { PushService } from '@core/services';
  import SaveCalendarModal from './SaveCalendarModal.svelte';
  import SavedCalendarsList from './SavedCalendarsList.svelte';
  import SelectionBar from './SelectionBar.svelte';
  import type { EventWithDetails, EventType } from '../../types';
  import { supabase } from '@data';
  import { t } from '../../i18n';

  let events = $state<EventWithDetails[]>([]);
  let loading = $state(true);
  let error = $state('');
  let exporting = $state(false);
  let showSaveModal = $state(false);
  let savedCalendarsRefresh = $state(0);
  let pushSupported = $state(false);
  let pushEnabled = $state(false);
  let enablingPush = $state(false);
  let sendingTestPush = $state(false);
  // Outcome of the last test notification, shown under the buttons.
  let testPushResult = $state<{ ok: boolean; message: string } | null>(null);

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

  // The notification block is behind the `notifications` flag. The flag may load after
  // this page mounts, so the push check runs once, as soon as the block is allowed.
  const notificationsFlag = featureEnabled('notifications');
  let pushChecked = false;

  async function checkPush() {
    try {
      pushSupported = PushService.isSupported();
      pushEnabled = pushSupported && await PushService.isSubscribed();
    } catch (error) {
      console.warn('[push] Could not read the push subscription; showing push as off.', error);
      pushEnabled = false;
    }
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
    navigate(href);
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

  async function handleEnablePush() {
    enablingPush = true;
    try {
      await PushService.subscribe();
      pushEnabled = true;
    } catch (error) {
      // Includes the user declining the permission prompt; the toggle stays off.
      console.warn('[push] Could not turn on push notifications.', error);
      pushEnabled = false;
    } finally {
      enablingPush = false;
    }
  }

  async function handleDisablePush() {
    enablingPush = true;
    try {
      await PushService.unsubscribe();
      pushEnabled = false;
    } finally {
      enablingPush = false;
    }
  }

  // The function answers 200 even when every device failed, so the counts decide what to show.
  function describeTestPush(sent: number, failed: number): { ok: boolean; message: string } {
    if (sent === 0 && failed === 0) return { ok: false, message: $t.myEvents.notifTestNoDevices };
    const message = $t.myEvents.notifTestResult
      .replace('{sent}', String(sent))
      .replace('{failed}', String(failed));
    return { ok: failed === 0, message };
  }

  async function handleTestPush() {
    sendingTestPush = true;
    testPushResult = null;
    try {
      const { data, error: invokeError } = await supabase.functions.invoke<{ sent?: number; failed?: number }>(
        'send-push-notifications',
        { body: { test: true } },
      );
      if (invokeError) throw invokeError;
      testPushResult = describeTestPush(data?.sent ?? 0, data?.failed ?? 0);
    } catch (e) {
      console.warn('[push] Test notification failed.', e);
      testPushResult = { ok: false, message: $t.myEvents.notifTestFailed };
    } finally {
      sendingTestPush = false;
    }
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
  let isLoggedIn = $derived(!!$authStore.user);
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
  let showNotifications = $derived($notificationsFlag && isLoggedIn);
  $effect(() => {
    if (showNotifications && !pushChecked) {
      pushChecked = true;
      untrack(checkPush);
    }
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

  {#if selectionError}
    <div class="selection-error">
      <Alert type="danger" message={selectionError} />
    </div>
  {/if}

  {#if isLoggedIn}
    <SavedCalendarsList
      refreshTrigger={savedCalendarsRefresh}
      onloadstart={markLoadStarted}
      onload={handleLoadCalendar}
      onloaderror={() => showSelectionResult('load-calendar', $t.myEvents.loadCalendarFailed)}
    />
  {/if}

  {#if showNotifications && !loading}
    <div class="notif-section">
      <h2 class="notif-title">{$t.myEvents.notifTitle}</h2>
      <p class="notif-description">{$t.myEvents.notifDescription}</p>

      {#if !pushSupported}
        <p class="notif-unsupported">{$t.myEvents.notifPushUnsupported}</p>
      {:else if !pushEnabled}
        <Button variant="secondary" onclick={handleEnablePush} disabled={enablingPush}>
          {$t.myEvents.notifEnablePush}
        </Button>
      {:else}
        <p class="notif-enabled">{$t.myEvents.notifPushEnabled}</p>
        <div class="notif-actions">
          <Button variant="secondary" onclick={handleTestPush} disabled={sendingTestPush || enablingPush}>
            {sendingTestPush ? $t.myEvents.notifTesting : $t.myEvents.notifTestPush}
          </Button>
          <Button variant="secondary" onclick={handleDisablePush} disabled={enablingPush || sendingTestPush}>
            {$t.myEvents.notifDisablePush}
          </Button>
        </div>
        {#if testPushResult}
          <p class="notif-test-result" class:failed={!testPushResult.ok} role="status">{testPushResult.message}</p>
        {/if}
      {/if}
    </div>
  {/if}

  {#if loading}
    <div class="loading-container">
      <LoadingSpinner />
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
    max-width: 800px;
    margin: 0 auto;
    padding: var(--spacing-xl) var(--spacing-md);
  }

  .header {
    margin-block-end: var(--spacing-lg);
  }

  h1 {
    font-family: var(--font-family-heading);
    font-size: var(--font-size-4xl);
    font-weight: var(--font-weight-bold);
    margin: 0 0 var(--spacing-xs);
    color: var(--color-text-primary);
  }

  .subtitle {
    color: var(--color-text-secondary);
    margin: 0;
  }

  .selection-error {
    margin-block-end: var(--spacing-lg);
  }

  .loading-container {
    display: flex;
    justify-content: center;
    padding: var(--spacing-3xl) 0;
  }

  .error-container {
    background: var(--color-bg-primary);
    border: 2px solid var(--color-danger);
    border-radius: var(--border-radius-md);
    padding: var(--spacing-md);
  }

  .error {
    color: var(--color-danger);
    text-align: center;
    margin: 0;
  }

  .type-selector {
    display: flex;
    align-items: center;
    gap: var(--spacing-sm-plus);
    margin-bottom: var(--spacing-md);
    flex-wrap: wrap;
  }

  .type-selector-label {
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.04em;
    white-space: nowrap;
  }

  .type-buttons {
    display: flex;
    gap: var(--spacing-xs);
    flex-wrap: wrap;
  }

  .timeline {
    display: flex;
    flex-direction: column;
  }

  .notif-section {
    margin-top: var(--spacing-xl);
    margin-bottom: var(--spacing-xl);
    padding: var(--spacing-lg);
    background: var(--color-bg-primary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
  }

  .notif-title {
    font-size: var(--font-size-xl);
    font-weight: var(--font-weight-bold);
    color: var(--color-text-primary);
    margin: 0 0 var(--spacing-sm) 0;
  }

  .notif-description {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
    margin: 0 0 var(--spacing-md) 0;
    line-height: 1.5;
  }

  .notif-enabled {
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    color: var(--color-success);
    margin: 0 0 var(--spacing-md) 0;
  }

  .notif-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-sm);
  }

  .notif-test-result {
    font-size: var(--font-size-sm);
    color: var(--color-success);
    margin: var(--spacing-sm) 0 0 0;
  }

  .notif-test-result.failed {
    color: var(--color-danger);
  }

  .notif-unsupported {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
    margin: 0;
  }

  @media (max-width: 640px) {
    .type-selector {
      flex-direction: column;
      align-items: flex-start;
    }
  }
</style>
