<script lang="ts">
  import { tick } from 'svelte';
  import { onMount, untrack } from 'svelte';
  import { toUserMessage } from '@shared/utils';
  import { LoadingSpinner, Alert, Button } from '@ui';
  import { eventsStore, filtersStore, authStore, selectedEventIds, loadUserSelections, toggleEventSelection } from '@core/stores';
  import { EventsService } from '@core/services';
  import { t, interpolate } from '../../i18n';
  import { goto } from '$app/navigation';
  import CalendarHero from './CalendarHero.svelte';
  import CalendarRaceRow from './CalendarRaceRow.svelte';
  import AccountCTA from './AccountCTA.svelte';
  import AdSlot from '@shared/AdSlot.svelte';
  import { isSignupDismissed, dismissSignup } from './signup-dismiss';
  import { calendarSplit } from './visible-events';

  interface Props {
    /** AdSense unit id for the ad in the list (narrow layout), or '' for no ad. */
    listAdUnit?: string;
  }

  let { listAdUnit = '' }: Props = $props();

  let { hero, upcoming, pastByYear } = $derived($calendarSplit);
  // The list ad follows the 5th upcoming race, or the last one when there are fewer.
  let adAfter = $derived(Math.min(5, upcoming.length) - 1);
  let isEmpty = $derived(!hero && upcoming.length === 0 && pastByYear.length === 0);

  // Reactive so every count re-renders when the language changes.
  let countLabel = $derived((count: number): string =>
    count === 1 ? $t.calendar.raceCountOne : interpolate($t.calendar.raceCount, { count }));

  // Saving is for accounts only: signed-out visitors see no save star.
  let canSave = $derived($authStore.user !== null);

  // The narrow layout's sign-up card; from 1024px the sidebar has it instead.
  let signupClosed = $state(isSignupDismissed());
  let showSignup = $derived(!$authStore.loading && $authStore.user === null && !signupClosed);

  let list: HTMLDivElement;

  async function closeSignup() {
    signupClosed = true;
    dismissSignup();
    await tick();
    // The close button is gone; keep keyboard users at the list instead of the page top.
    (list.querySelector<HTMLElement>('.list-title') ?? list).focus({ preventScroll: true });
  }

  let previousUserId: string | null | undefined = undefined;
  // A save the account rejects is shown above the list; the list itself stays visible.
  let saveError = $state('');

  // The message belongs to the race whose save failed: only a later successful save of that
  // same race clears it, so saving another race never hides a failure that still stands.
  let failedEventId = $state<string | null>(null);

  // A result only counts for the account the save started for: after a sign-in or sign-out
  // the message is reset, and a late result from the previous account is ignored.
  // Each race remembers its latest save: an older save of the same race that finishes late
  // (possible after the store's queue timeout) never overrides the newer one's result.
  const latestSave = new Map<string, number>();
  let saveCounter = 0;

  async function save(eventId: string) {
    const attempt = ++saveCounter;
    latestSave.set(eventId, attempt);
    const owner = $authStore.user?.id ?? null;
    const counts = () => owner === ($authStore.user?.id ?? null) && latestSave.get(eventId) === attempt;
    try {
      await toggleEventSelection(eventId);
      if (counts() && eventId === failedEventId) {
        saveError = '';
        failedEventId = null;
      }
    } catch (error) {
      console.warn('[selection] Could not update the saved state of an event.', error);
      if (!counts()) return;
      saveError = $t.calendar.selectionUpdateFailed;
      failedEventId = eventId;
    }
  }

  /**
   * `keepShown`: races already on screen (from the build, or an earlier visit) stay while the
   * current list loads, and stay if it fails, instead of a spinner or an error.
   */
  async function loadAll(failMessage: string, keepShown = false) {
    const keep = keepShown && $eventsStore.events.length > 0;
    try {
      if (!keep) eventsStore.setLoading(true);
      const [events, eventTypes, locations] = await Promise.all([
        EventsService.getAllEvents(),
        EventsService.getEventTypes(),
        EventsService.getLocations(),
      ]);
      eventsStore.setEvents(events);
      eventsStore.setEventTypes(eventTypes);
      eventsStore.setLocations(locations);
    } catch (error) {
      if (keep) console.warn('[calendar] Could not refresh the races; showing the loaded list.', error);
      else eventsStore.setError(toUserMessage(error, failMessage));
    } finally {
      eventsStore.setLoading(false);
    }
  }

  $effect(() => {
    const currentUserId = $authStore.user?.id ?? null;
    if (previousUserId !== undefined && previousUserId !== currentUserId) {
      saveError = '';
      failedEventId = null;
      // Only the account switch re-runs this; what the loaders read must not.
      untrack(() => {
        loadAll('Failed to reload events');
        loadUserSelections();
      });
    }
    previousUserId = currentUserId;
  });

  onMount(() => {
    loadUserSelections();
    loadAll('Failed to load events', true);
  });
</script>

{#snippet signup()}
  {#if showSignup}
    <div class="list-signup"><AccountCTA onclose={closeSignup} /></div>
  {/if}
{/snippet}

<div class="event-list" tabindex="-1" bind:this={list}>
  {#if !$eventsStore.loading && ($eventsStore.error || !hero)}
    {@render signup()}
  {/if}

  {#if $eventsStore.loading}
    <div class="loading-container">
      <LoadingSpinner size="lg" />
    </div>
  {:else if $eventsStore.error}
    <Alert type="danger" message={$eventsStore.error} />
  {:else if isEmpty}
    <div class="empty-state">
      <h3>{$t.calendar.noEventsTitle}</h3>
      <p>{$t.calendar.noEventsDescription}</p>
      <Button variant="secondary" onclick={() => filtersStore.reset()}>{$t.filters.resetFilters}</Button>
    </div>
  {:else}
    {#if saveError}
      <Alert type="danger" message={saveError} />
    {/if}
    {#if hero}
      <CalendarHero
        event={hero}
        saved={$selectedEventIds.has(hero.id)}
        {canSave}
        onsave={() => hero && save(hero.id)}
        onnavigate={goto}
      />
      {@render signup()}
    {/if}

    {#if upcoming.length > 0}
      <div class="list-head">
        <h2 class="list-title" tabindex="-1">{$t.calendar.thenHeading}</h2>
        <span class="count">{countLabel(upcoming.length)}</span>
      </div>

      <div class="timeline">
        {#each upcoming as event, index (event.id)}
          <CalendarRaceRow
            {event}
            saved={$selectedEventIds.has(event.id)}
            {canSave}
            onnavigate={goto}
            onsave={() => save(event.id)}
          />
          {#if listAdUnit && index === adAfter}
            <AdSlot position="list" unitId={listAdUnit} />
          {/if}
        {/each}
      </div>
    {/if}

    {#if pastByYear.length > 0}
      <section class="previous" aria-labelledby="previous-races-heading">
        <h2 class="list-title previous-title" id="previous-races-heading">{$t.calendar.previousHeading}</h2>
        {#each pastByYear as group (group.year)}
          <div class="list-head">
            <h3 class="list-title" tabindex="-1">{group.year}</h3>
            <span class="count">{countLabel(group.events.length)}</span>
          </div>
          <div class="timeline">
            {#each group.events as event (event.id)}
              <CalendarRaceRow
                {event}
                headingLevel={4}
                saved={$selectedEventIds.has(event.id)}
                {canSave}
                onnavigate={goto}
                onsave={() => save(event.id)}
              />
            {/each}
          </div>
        {/each}
      </section>
    {/if}
  {/if}
</div>

<style>
  .event-list {
    width: 100%;
  }

  .list-signup { margin-block: var(--spacing-md); }

  .list-signup:first-child { margin-block-start: 0; }

  @media (min-width: 1024px) {
    .list-signup { display: none; }
  }

  .loading-container {
    align-items: center;
    display: flex;
    justify-content: center;
    min-height: 300px;
  }

  .empty-state {
    align-items: center;
    color: var(--color-text-secondary);
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
    padding: var(--spacing-2xl);
    text-align: center;
  }

  .empty-state h3 {
    color: var(--color-text-primary);
    font-family: var(--font-family-heading);
    font-size: var(--font-size-2xl);
    margin: 0;
  }

  .empty-state p { margin: 0 0 var(--spacing-sm); }

  .list-head {
    align-items: baseline;
    display: flex;
    justify-content: space-between;
    margin-block: var(--spacing-xl) var(--spacing-sm);
  }

  .list-title {
    color: var(--color-text-muted);
    font-family: var(--font-family-heading);
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-bold);
    letter-spacing: 0.2em;
    margin: 0;
    text-transform: uppercase;
  }

  .previous {
    margin-block-start: var(--spacing-2xl);
  }

  .previous-title {
    color: var(--color-text-primary);
  }

  .count {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }
</style>
