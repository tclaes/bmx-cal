<script lang="ts">
  import EventFilters from './EventFilters.svelte';
  import EventList from './EventList.svelte';
  import ExportButton from './ExportButton.svelte';
  import SubscribeCalendar from './SubscribeCalendar.svelte';
  import AccountCTA from './AccountCTA.svelte';
  import HomeIntro from './HomeIntro.svelte';
  import AdSlot from '@shared/AdSlot.svelte';
  import { untrack } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import { authStore, eventsStore, homeAdSlots } from '@core/stores';
  import type { EventType, EventWithDetails } from '@types';
  import { t } from '../../i18n';
  import { visibleEvents } from './visible-events';

  interface Props {
    /** The public races and race types the build read (src/routes/[[lang=lang]]/+page.server.ts). */
    built?: { events: EventWithDetails[]; eventTypes: EventType[] };
  }

  let { built }: Props = $props();

  // They fill the empty store before the first render, so the browser's first render matches the
  // prerendered HTML; EventList then loads the current races. Once, on purpose: later changes
  // come from that load, not from the build.
  untrack(() => built && eventsStore.seed(built.events, built.eventTypes));

  let isAuthenticated = $derived($authStore.user !== null);
  // Not while the sign-in state is still loading, so members never see the card flash by.
  let isSignedOut = $derived(!$authStore.loading && !isAuthenticated);
  // The sidebar ad only exists in the wide layout; the narrow one has its ad in the list.
  // Same breakpoint as the sidebar layout in the styles below: only one ad may ever mount.
  const wide = new MediaQuery('min-width: 1024px', false);
  // An ad only ever stands next to races, never next to a spinner, an error or an empty list.
  // The ad in the list needs no such check: it follows a race.
  let showsRaces = $derived(!$eventsStore.loading && !$eventsStore.error && $visibleEvents.length > 0);

  // The page has a subscribe block per layout; the intro's link opens both, as only one shows.
  let subscribeOpen = $state(false);
</script>

<div class="calendar-view">
  <h1 class="visually-hidden">{$t.calendar.title}</h1>

  <div class="calendar-layout">
    <aside class="calendar-sidebar" aria-label={$t.calendar.sidebar}>
      {#if isSignedOut}
        <div class="sidebar-signup"><AccountCTA /></div>
      {/if}
      <EventFilters />
      {#if isAuthenticated}
        <div class="export"><ExportButton /></div>
      {/if}
      <div class="subscribe-sidebar" id="subscribe-sidebar"><SubscribeCalendar bind:open={subscribeOpen} /></div>
      {#if wide.current && showsRaces && $homeAdSlots.sidebar}
        <div class="sidebar-ad">
          <AdSlot position="sidebar" unitId={$homeAdSlots.sidebar} />
        </div>
      {/if}
    </aside>

    <div class="calendar-main">
      <HomeIntro
        subscribeHref={wide.current ? '#subscribe-sidebar' : '#subscribe'}
        onsubscribe={() => (subscribeOpen = true)}
      />
      <EventList listAdUnit={wide.current ? '' : $homeAdSlots.list} />
      <div class="subscribe-below" id="subscribe"><SubscribeCalendar bind:open={subscribeOpen} /></div>
    </div>
  </div>
</div>

<style>
  .calendar-view {
    margin: 0 auto;
    max-width: var(--layout-max-width);
    padding: var(--spacing-md) var(--layout-gutter);
    width: 100%;
  }

  .visually-hidden {
    block-size: 1px;
    clip-path: inset(50%);
    inline-size: 1px;
    overflow: hidden;
    position: absolute;
    white-space: nowrap;
  }

  .calendar-layout {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-lg);
  }

  /* Mobile: filters sit above the list, collapsed behind their toggle */
  .calendar-sidebar {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
    order: -1;
  }

  /* Below 1024px the list shows the sign-up card, under the next race. */
  .export,
  .sidebar-signup,
  .subscribe-sidebar { display: none; }

  .subscribe-below { margin-block-start: var(--spacing-lg); }

  /* Clear of the sticky header when the intro links to them. */
  .subscribe-below,
  .subscribe-sidebar { scroll-margin-block-start: calc(var(--header-height) + var(--spacing-lg)); }

  .calendar-main { min-width: 0; }

  @media (min-width: 1024px) {
    .calendar-view { padding: var(--spacing-xl) var(--layout-gutter); }

    .calendar-layout {
      align-items: start;
      display: grid;
      gap: var(--spacing-xl);
      grid-template-columns: minmax(0, 1fr) 360px;
    }

    .calendar-sidebar {
      grid-column: 2;
      grid-row: 1;
      order: 0;
      position: sticky;
      top: calc(var(--header-height) + var(--spacing-lg));
    }

    .calendar-main {
      grid-column: 1;
      grid-row: 1;
    }

    .export,
    .sidebar-signup,
    .subscribe-sidebar { display: block; }

    .subscribe-below { display: none; }
  }

  /* With the ad the sidebar is about 820px tall: on a lower screen a sticky sidebar would keep
     the ad cut off, so it scrolls with the page there instead. */
  @media (min-width: 1024px) and (max-height: 959px) {
    .calendar-sidebar:has(.sidebar-ad) { position: static; }
  }
</style>
