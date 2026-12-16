<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { LoadingSpinner, Alert, Link } from '@ui';
  import { eventsStore, authStore, selectedEventIds, loadUserSelections, toggleEventSelection } from '@core/stores';
  import { EventsService } from '@core/services';
  import { canEditEvent, getRaceView, canRegister as canRegisterFor, cityName } from '@shared/utils';
  import { routeParams } from '../../router';
  import { t } from '../../i18n';
  import EventEditor from './EventEditor.svelte';
  import EventDetailHeader from './EventDetailHeader.svelte';
  import EventDetailFacts from './EventDetailFacts.svelte';
  import EventRegistration from './EventRegistration.svelte';
  import EventDetailActions from './EventDetailActions.svelte';
  import { createEventLoader } from './event-loader.svelte';
  import { createSaveAction } from './save-action.svelte';

  const loader = createEventLoader({
    findCached: (id) => $eventsStore.events.find((e) => e.id === id),
    onreloaded: async () => eventsStore.setEvents(await EventsService.getAllEvents()),
  });

  // Compare with the requested race, not the shown one: while another race is still loading
  // the page keeps showing the previous race, and its late save result must not land on the new one.
  const saving = createSaveAction({
    isCurrent: (id) => id === loader.requestedId,
    toggle: toggleEventSelection,
    message: () => $t.calendar.selectionUpdateFailed,
  });

  let editing = $state(false);

  onMount(() => {
    loadUserSelections();
  });

  let id = $derived($routeParams.id as string | undefined);
  $effect(() => {
    if (id && id !== loader.requestedId) {
      const next = id;
      // Only a new id reloads; what load() reads must not re-run this effect.
      untrack(() => {
        saving.reset();
        loader.load(next);
      });
    }
  });

  let event = $derived(loader.event);
  let view = $derived(event ? getRaceView(event, $t, $cityName) : null);
  let canRegister = $derived(!!event && canRegisterFor(event, view?.status));
  let saved = $derived(event ? $selectedEventIds.has(event.id) : false);
  let canEdit = $derived(event ? canEditEvent(event, $authStore.user) : false);
  // Saving is for accounts only: signed-out visitors get no save control.
  let canSave = $derived($authStore.user !== null);
  $effect(() => {
    if (typeof document !== 'undefined') {
      document.title = view ? `${view.title} - BMX Kalender` : document.title;
    }
  });
</script>

<div class="detail">
  <Link variant="plain" class="back" href="/">← {$t.calendar.backToCalendar}</Link>

  {#if loader.loading}
    <div class="center"><LoadingSpinner size="lg" /></div>
  {:else if loader.error}
    <Alert type="danger" message={loader.error} />
  {:else if !event || !view}
    <div class="not-found">
      <h1>{$t.calendar.notFoundTitle}</h1>
      <p>{$t.calendar.notFoundDescription}</p>
      <Link variant="plain" class="register" href="/">{$t.calendar.backToCalendar}</Link>
    </div>
  {:else}
    <article class="card">
      <EventDetailHeader {event} ongoing={view.ongoing} />
      <EventDetailFacts {event} locationLabel={view.locationLabel} />

      {#if view.status}
        <EventRegistration {event} status={view.status} {canRegister} />
      {/if}

      {#if saving.error}
        <Alert type="danger" message={saving.error} />
      {/if}
      <EventDetailActions
        livestreamUrl={view.ongoing ? event.livestream_url : null}
        {canSave}
        {saved}
        {canEdit}
        onsave={() => event && saving.save(event.id)}
        onedit={() => (editing = true)}
      />
    </article>

    {#if canEdit}
      <EventEditor
        {event}
        eventTypes={$eventsStore.eventTypes}
        bind:open={editing}
        onsaved={loader.reload}
        onclose={() => (editing = false)}
      />
    {/if}
  {/if}
</div>

<style>
  .detail {
    max-width: 800px;
    margin: 0 auto;
    padding: var(--spacing-md);
  }

  .detail :global(.back) {
    display: inline-flex;
    align-items: center;
    min-block-size: var(--touch-target-min);
    color: var(--color-primary-hover);
    text-decoration: none;
  }

  .center {
    display: flex;
    justify-content: center;
    padding: var(--spacing-2xl);
  }

  .card, .not-found {
    margin-block-start: var(--spacing-sm);
    padding: var(--spacing-lg);
    border-radius: var(--hero-radius);
    background-color: var(--hero-bg);
    background-image: var(--hero-stripe);
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
  }

  .not-found h1 {
    margin: 0;
    font-family: var(--font-family-heading);
    font-size: var(--font-size-4xl);
    font-style: italic;
    text-transform: uppercase;
    line-height: var(--line-height-tight);
    color: var(--color-text-primary);
    overflow-wrap: break-word;
  }

  /* Same look as the register button in EventRegistration.svelte. */
  .not-found :global(.register) {
    display: flex;
    align-items: center;
    justify-content: center;
    min-block-size: calc(var(--touch-target-min) + var(--spacing-sm));
    border-radius: var(--border-radius-lg);
    background-color: var(--color-accent);
    color: var(--color-text-on-accent);
    font-family: var(--font-family-heading);
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-bold);
    letter-spacing: 0.06em;
    text-decoration: none;
    text-transform: uppercase;
  }

  .not-found :global(.register:hover) { background-color: var(--color-accent-hover); }

  @media (min-width: 768px) {
    .card, .not-found { padding: var(--spacing-xl); }

    .not-found :global(.register) {
      align-self: flex-start;
      padding-inline: var(--spacing-xl);
    }
    .not-found h1 { font-size: 48px; }
  }
</style>
