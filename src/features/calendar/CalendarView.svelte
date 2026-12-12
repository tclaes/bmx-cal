<script lang="ts">
  import EventFilters from './EventFilters.svelte';
  import EventList from './EventList.svelte';
  import ExportButton from './ExportButton.svelte';
  import SubscribeCalendar from './SubscribeCalendar.svelte';
  import AccountCTA from './AccountCTA.svelte';
  import { authStore } from '@core/stores';
  import { t } from '../../i18n';

  let isAuthenticated = $derived($authStore.user !== null);
  // Not while the sign-in state is still loading, so members never see the card flash by.
  let isSignedOut = $derived(!$authStore.loading && !isAuthenticated);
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
      <div class="subscribe-sidebar"><SubscribeCalendar /></div>
    </aside>

    <div class="calendar-main">
      <EventList />
      <div class="subscribe-below"><SubscribeCalendar /></div>
    </div>
  </div>
</div>

<style>
  .calendar-view {
    width: 100%;
    max-width: var(--layout-max-width);
    margin: 0 auto;
    padding: var(--spacing-md) var(--layout-gutter);
  }

  .visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .calendar-layout {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-lg);
  }

  /* Mobile: filters sit above the list, collapsed behind their toggle */
  .calendar-sidebar {
    order: -1;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
  }

  /* Below 1024px the list shows the sign-up card, under the next race. */
  .export,
  .sidebar-signup,
  .subscribe-sidebar { display: none; }

  .subscribe-below { margin-block-start: var(--spacing-lg); }

  .calendar-main { min-width: 0; }

  @media (min-width: 1024px) {
    .calendar-view { padding: var(--spacing-xl) var(--layout-gutter); }

    .calendar-layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 360px;
      gap: var(--spacing-xl);
      align-items: start;
    }

    .calendar-sidebar {
      order: 0;
      grid-column: 2;
      grid-row: 1;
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
</style>
