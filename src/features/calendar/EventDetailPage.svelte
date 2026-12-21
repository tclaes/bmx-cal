<script lang="ts">
  import { onMount, untrack, type Snippet } from 'svelte';
  import { Alert, Link, LoadingStatus } from '@ui';
  import { eventsStore, authStore, selectedEventIds, loadUserSelections, toggleEventSelection } from '@core/stores';
  import { EventsService } from '@core/services';
  import { canEditEvent, getRaceView, canRegister as canRegisterFor, cityName, formatLongDate } from '@shared/utils';
  import type { EventWithDetails } from '@types';
  import { page } from '$app/state';
  import { localHref, t } from '../../i18n';
  import EventEditor from './EventEditor.svelte';
  import EventDetailHeader from './EventDetailHeader.svelte';
  import EventDetailFacts from './EventDetailFacts.svelte';
  import EventRegistration from './EventRegistration.svelte';
  import EventDetailActions from './EventDetailActions.svelte';
  import EventDetailSkeleton from './EventDetailSkeleton.svelte';
  import EventBackground from './EventBackground.svelte';
  import RelatedRaces from './RelatedRaces.svelte';
  import RaceStructuredData from './RaceStructuredData.svelte';
  import { createEventLoader } from './event-loader.svelte';
  import { createSaveAction } from './save-action.svelte';
  import { raceMapsUrl, raceSummary } from './race-texts';
  import { relatedRaces, type BuiltRace } from './related-races';

  interface Props {
    /** The race from the build (prerendered page): shown at once, then loaded again. */
    built?: BuiltRace | null;
    /** Title and description for the page head, once there is a race. */
    meta?: Snippet<[{ path: string; title: string; description: string }]>;
  }

  let { built = null, meta }: Props = $props();

  const loader = createEventLoader({
    initial: untrack(() => built?.race),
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

  // The upcoming races of the build, replaced by the current ones. The loaded calendar, when
  // there is one, has them all already.
  let upcoming = $state.raw<EventWithDetails[]>(untrack(() => built?.upcoming ?? []));
  let calendar = $derived($eventsStore.events.length > 0 ? $eventsStore.events : upcoming);

  async function loadUpcoming() {
    if ($eventsStore.events.length > 0) return;
    try {
      upcoming = await EventsService.getUpcomingEvents();
    } catch (error) {
      console.warn('[race] Could not load the related races.', error);
    }
  }

  onMount(() => {
    loadUserSelections();
    loadUpcoming();
  });

  let id = $derived(page.params.id);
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
  let summary = $derived(event && view ? raceSummary(event, view, $t) : '');
  let related = $derived(event ? relatedRaces(event, calendar) : null);
  let mapsUrl = $derived(event ? raceMapsUrl(event) : '');
  let notFound = $derived(!loader.loading && !loader.error && !event);
</script>

<svelte:head>
  {#if notFound}<meta name="robots" content="noindex" />{/if}
</svelte:head>

<div class="detail">
  <Link variant="plain" class="back" href={$localHref('/')}>← {$t.calendar.backToCalendar}</Link>

  <LoadingStatus loading={loader.loading} label={$t.common.loading} />
  {#if loader.loading}
    <EventDetailSkeleton />
  {:else if loader.error}
    <Alert type="danger" message={loader.error} />
  {:else if !event || !view}
    <div class="not-found">
      <h1>{$t.calendar.notFoundTitle}</h1>
      <p>{$t.calendar.notFoundDescription}</p>
      <Link variant="plain" class="register" href={$localHref('/')}>{$t.calendar.backToCalendar}</Link>
    </div>
  {:else}
    {@render meta?.({
      path: view.href,
      title: `${view.title} – ${formatLongDate(event.date)} – BMX Kalender`,
      description: summary,
    })}
    <RaceStructuredData {event} title={view.title} {summary} />
    <article class="card">
      <EventDetailHeader {event} ongoing={view.ongoing} />
      <EventDetailFacts {event} locationLabel={view.locationLabel} {mapsUrl} {summary} />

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

    <div class="more">
      <EventBackground {event} {mapsUrl} />
      {#if related}
        <RelatedRaces heading={$t.racePage.atTrackHeading} races={related.atTrack} />
        <RelatedRaces heading={$t.racePage.ofTypeHeading} races={related.ofType} />
      {/if}
    </div>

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
    margin: 0 auto;
    max-width: 800px;
    padding: var(--spacing-md);
  }

  .detail :global(.back) {
    align-items: center;
    color: var(--color-primary-hover);
    display: inline-flex;
    min-block-size: var(--touch-target-min);
    text-decoration: none;
  }

  .card, .not-found {
    background-color: var(--hero-bg);
    background-image: var(--hero-stripe);
    border-radius: var(--hero-radius);
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
    margin-block-start: var(--spacing-sm);
    padding: var(--spacing-lg);
  }

  .more {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xl);
    margin-block-start: var(--spacing-xl);
  }

  .not-found h1 {
    color: var(--color-text-primary);
    font-family: var(--font-family-heading);
    font-size: var(--font-size-4xl);
    font-style: italic;
    line-height: var(--line-height-tight);
    margin: 0;
    overflow-wrap: break-word;
    text-transform: uppercase;
  }

  /* Same look as the register button in EventRegistration.svelte. */
  .not-found :global(.register) {
    align-items: center;
    background-color: var(--color-accent);
    border-radius: var(--border-radius-lg);
    color: var(--color-text-on-accent);
    display: flex;
    font-family: var(--font-family-heading);
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-bold);
    justify-content: center;
    letter-spacing: 0.06em;
    min-block-size: calc(var(--touch-target-min) + var(--spacing-sm));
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
