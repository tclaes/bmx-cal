<script lang="ts">
  import { filtersStore, eventsStore, authStore } from '@core/stores';
  import { Input, TypeChip } from '@ui';
  import { t } from '../../i18n';

  let expanded = $state(false);
  let showMore = $state(false);

  let eventTypes = $derived($eventsStore.eventTypes);
  let selected = $derived($filtersStore.selectedEventTypes);
  let activeCount =
    $derived(selected.length +
    ($filtersStore.startDate ? 1 : 0) +
    ($filtersStore.endDate ? 1 : 0) +
    ($filtersStore.searchQuery ? 1 : 0) +
    ($filtersStore.showPastEvents ? 1 : 0));

  // From 1024px, signed-out visitors get the dates and past races behind "More filters".
  // An active one is never hidden, and stays open while it is being edited.
  // Not while the sign-in state loads, so members never see the filters tucked away.
  let signedOut = $derived(!$authStore.loading && $authStore.user === null);
  let secondaryActive = $derived(!!($filtersStore.startDate || $filtersStore.endDate || $filtersStore.showPastEvents));

  $effect(() => {
    if (secondaryActive) showMore = true;
  });

  function setDates(start: string, end: string) {
    filtersStore.setDateRange(start || null, end || null);
  }
</script>

<section class="filters-wrapper" aria-label={$t.filters.title}>
  <button
    class="toggle"
    type="button"
    aria-expanded={expanded}
    aria-controls="calendar-filters"
    onclick={() => (expanded = !expanded)}
  >
    <span>{expanded ? $t.filters.hideFilters : $t.filters.showFilters}</span>
    {#if activeCount > 0}<span class="badge">{activeCount}</span>{/if}
  </button>

  <div id="calendar-filters" class="filters" class:collapsed={!expanded}>
    <div class="group">
      <Input
        id="filter-search"
        type="search"
        label={$t.filters.search}
        labelStyle="caps"
        placeholder={$t.filters.searchPlaceholder}
        value={$filtersStore.searchQuery}
        oninput={(e) => filtersStore.setSearchQuery(e.currentTarget.value)}
      />
    </div>

    <div class="group" role="group" aria-labelledby="filter-type">
      <span class="group-label" id="filter-type">{$t.filters.typeFilter}</span>
      <div class="chips">
        <TypeChip
          label={$t.filters.allChip}
          state={selected.length === 0 ? 'on' : 'off'}
          onclick={() => filtersStore.setEventTypes([])}
        />
        {#each eventTypes as type (type.id)}
          <TypeChip
            type={type.name}
            eventType={type}
            state={selected.includes(type.id) ? 'on' : 'off'}
            onclick={() => filtersStore.toggleEventType(type.id)}
          />
        {/each}
      </div>
    </div>

    {#if signedOut && !secondaryActive}
      <button type="button" class="more" aria-expanded={showMore} aria-controls="secondary-filters" onclick={() => (showMore = !showMore)}>
        {showMore ? $t.filters.fewerFilters : $t.filters.moreFilters}
      </button>
    {/if}

    <div id="secondary-filters" class="secondary" class:tucked={signedOut && !showMore && !secondaryActive}>
      <div class="group dates">
        <div class="date">
          <Input
            type="date"
            label={$t.filters.startDate}
            labelStyle="caps"
            value={$filtersStore.startDate ?? ''}
            onchange={(e) => setDates(e.currentTarget.value, $filtersStore.endDate ?? '')}
          />
        </div>
        <div class="date">
          <Input
            type="date"
            label={$t.filters.endDate}
            labelStyle="caps"
            value={$filtersStore.endDate ?? ''}
            onchange={(e) => setDates($filtersStore.startDate ?? '', e.currentTarget.value)}
          />
        </div>
      </div>

      <label class="check">
        <input type="checkbox" checked={$filtersStore.showPastEvents} onchange={() => filtersStore.toggleShowPastEvents()} />
        <span>{$t.filters.showPastEvents}</span>
      </label>
    </div>

    {#if activeCount > 0}
      <button type="button" class="reset" onclick={() => filtersStore.reset()}>{$t.filters.resetFilters}</button>
    {/if}
  </div>
</section>

<style>
  .filters-wrapper {
    background-color: var(--color-bg-tertiary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-lg);
    padding: var(--spacing-md);
  }

  .toggle {
    align-items: center;
    color: var(--color-text-primary);
    cursor: pointer;
    display: flex;
    font-family: var(--font-family-heading);
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-bold);
    inline-size: 100%;
    justify-content: space-between;
    letter-spacing: 0.06em;
    min-block-size: var(--touch-target-min);
    text-transform: uppercase;
  }

  .badge {
    background-color: var(--color-primary);
    border-radius: var(--border-radius-full);
    color: var(--color-text-on-accent);
    font-size: var(--font-size-sm);
    min-inline-size: 24px;
    padding-inline: var(--spacing-xs);
    text-align: center;
  }

  .filters {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
    margin-block-start: var(--spacing-md);
  }

  .filters.collapsed { display: none; }

  .group {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
  }

  .group-label {
    color: var(--color-text-muted);
    font-family: var(--font-family-heading);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-bold);
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-sm);
  }

  .dates {
    flex-direction: row;
    gap: var(--spacing-sm);
  }

  .date {
    flex: 1;
    min-inline-size: 0;
  }

  .check {
    align-items: center;
    color: var(--color-text-primary);
    cursor: pointer;
    display: flex;
    gap: var(--spacing-sm);
    min-block-size: var(--touch-target-min);
  }

  .check input {
    accent-color: var(--color-primary);
    block-size: 22px;
    inline-size: 22px;
  }

  .secondary {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
  }

  /* Below 1024px the whole panel is already behind its own toggle. */
  .more { display: none; }

  .more,
  .reset {
    color: var(--color-primary-hover);
    cursor: pointer;
    min-block-size: var(--touch-target-min);
    text-align: start;
    text-decoration: underline;
  }

  @media (min-width: 1024px) {
    .toggle { display: none; }

    .more { display: block; }

    .secondary.tucked { display: none; }

    .filters, .filters.collapsed {
      display: flex;
      margin-block-start: 0;
    }
  }
</style>
