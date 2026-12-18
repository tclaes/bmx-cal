<script lang="ts">
  import { TypeLabel, StartLight } from '@ui';
  import type { EventWithDetails } from '@types';
  import { t } from '../../i18n';
  import { getRaceView, canRegister as canRegisterFor, isPlainLeftClick, REGISTRATION_STATE, cityName } from '@shared/utils';

  interface Props {
    event: EventWithDetails;
    saved?: boolean;
    /** Show the save star; only signed-in users can save races. */
    canSave?: boolean;
    onsave?: () => void;
    /** A plain left click on the title; receives the detail page href. */
    onnavigate?: (href: string) => void;
  }

  let { event, saved = false, canSave = false, onsave, onnavigate }: Props = $props();

  let view = $derived(getRaceView(event, $t, $cityName));
  let canRegister = $derived(canRegisterFor(event, view.status));
  let showOpens = $derived(!canRegister && view.status?.state === REGISTRATION_STATE.soon && !!view.opensLabel);

  function mapsUrl(): string {
    return (
      event.location_details?.maps_url ??
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`
    );
  }

  function handleClick(e: MouseEvent) {
    if (!isPlainLeftClick(e)) return;
    e.preventDefault();
    onnavigate?.(view.href);
  }
</script>

<section class="hero" class:has-save={canSave} aria-labelledby="hero-title">
  <header class="top">
    <p class="label">{$t.calendar.heroLabel}</p>
    {#if view.status}
      <div class="light">
        <span class="light-text">{view.status.label}</span>
        <StartLight state={view.status.state} label={view.status.label} />
      </div>
    {/if}
  </header>

  <div class="main">
    <div class="date">
      <span class="day">{view.day}</span>
      <span class="date-text">
        <span class="month">{view.monthLong}</span>
        <span class="weekday">{view.weekday}</span>
      </span>
    </div>

    <div class="info">
      <h2 id="hero-title" class="title">
        <a href={view.href} onclick={handleClick}>{view.title}</a>
      </h2>
      <div class="where">
        {#if view.locationLabel}
          <p class="where-row">
            <svg class="pin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
            </svg>
            <a class="map" href={mapsUrl()} target="_blank" rel="noopener noreferrer" title={$t.calendar.viewOnMaps}>{view.locationLabel}</a>
          </p>
        {/if}
        {#if event.event_type}
          <p class="where-row">
            <TypeLabel eventType={event.event_type} />
            <span class="type-name">{event.event_type.name}</span>
          </p>
        {/if}
      </div>
    </div>
  </div>

  {#if canRegister || showOpens || canSave}
    <div class="actions" class:star-only={!canRegister && !showOpens}>
      {#if canRegister}
        <a class="register" href={event.registration_url} target="_blank" rel="noopener noreferrer">{$t.calendar.registerAction}</a>
      {:else if showOpens}
        <span class="opens">{view.opensLabel}</span>
      {/if}
      {#if canSave}
        <button
          type="button"
          class="save"
          class:saved
          aria-pressed={saved}
          aria-label={saved ? $t.calendar.saved : $t.calendar.save}
          onclick={() => onsave?.()}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2" stroke-linejoin="round">
            <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z" />
          </svg>
        </button>
      {/if}
    </div>
  {/if}

  {#if view.deadlineLabel && canRegister}
    <p class="deadline">{view.deadlineLabel}</p>
  {/if}
</section>

<style>
  .hero {
    background-color: var(--hero-bg);
    background-image: var(--hero-stripe);
    border-radius: var(--hero-radius);
    container-type: inline-size;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
    overflow: hidden;
    padding: var(--spacing-lg);
    position: relative;
  }

  .top {
    align-items: center;
    display: flex;
    gap: var(--spacing-md);
    justify-content: space-between;
    min-block-size: var(--touch-target-min);
  }

  /* The save star sits in the top-right corner, keep the light clear of it */
  .has-save .top {
    padding-inline-end: calc(var(--touch-target-min) + var(--spacing-sm));
  }

  .label {
    color: var(--color-primary-hover);
    font-family: var(--font-family-heading);
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-bold);
    letter-spacing: 0.2em;
    margin: 0;
    text-transform: uppercase;
  }

  .light {
    align-items: center;
    display: flex;
    gap: var(--spacing-sm);
  }

  .light-text {
    color: var(--color-text-secondary);
    display: none;
    font-size: var(--font-size-sm);
  }

  .main {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-lg);
  }

  .date {
    align-items: flex-end;
    display: flex;
    font-family: var(--font-family-heading);
    font-style: italic;
    font-weight: var(--font-weight-bold);
    gap: var(--spacing-md);
    line-height: 0.9;
    text-transform: uppercase;
  }

  .day {
    color: var(--color-text-primary);
    font-size: 88px;
    font-variant-numeric: tabular-nums;
  }

  .date-text {
    display: flex;
    flex-direction: column;
    padding-block-end: var(--spacing-xs);
  }

  .month {
    color: var(--color-accent);
    font-size: var(--font-size-3xl);
  }

  .weekday {
    color: var(--color-text-secondary);
    font-family: var(--font-family);
    font-size: var(--font-size-lg);
    font-style: normal;
    font-weight: var(--font-weight-normal);
    text-transform: none;
  }

  .title {
    font-family: var(--font-family-heading);
    font-size: var(--font-size-4xl);
    font-style: italic;
    font-weight: var(--font-weight-bold);
    line-height: var(--line-height-tight);
    margin: 0;
    overflow-wrap: break-word;
    text-transform: uppercase;
  }

  .title a {
    color: var(--color-text-primary);
    text-decoration: none;
  }

  .title a:hover { color: var(--color-primary-hover); }

  .where {
    color: var(--color-text-secondary);
    display: flex;
    flex-direction: column;
    font-size: var(--font-size-lg);
    gap: var(--spacing-md);
    margin-block-start: var(--spacing-sm);
  }

  .where-row {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-sm);
    margin: 0;
  }

  .pin { color: var(--color-primary); }

  .map {
    align-items: center;
    color: var(--color-text-primary);
    display: inline-flex;
    min-block-size: var(--touch-target-min);
    text-decoration: underline;
  }

  .actions {
    align-items: stretch;
    display: flex;
    gap: var(--spacing-md);
  }

  /* The star sits in the card's corner (absolute), so with the star alone the row would be
     empty but still add the card's gap. Drop its box; the star then positions against the card. */
  .actions.star-only {
    display: contents;
  }

  .register,
  .opens {
    align-items: center;
    border-radius: var(--border-radius-lg);
    display: flex;
    flex: 1;
    font-family: var(--font-family-heading);
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-bold);
    justify-content: center;
    letter-spacing: 0.06em;
    min-block-size: calc(var(--touch-target-min) + 8px);
    text-decoration: none;
    text-transform: uppercase;
  }

  .register {
    background-color: var(--color-accent);
    color: var(--color-text-on-accent);
  }

  .register:hover { background-color: var(--color-accent-hover); }

  .opens {
    border: 1px dashed var(--color-border);
    color: var(--color-text-secondary);
    font-size: var(--font-size-lg);
  }

  .save {
    align-items: center;
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-lg);
    color: var(--color-text-primary);
    cursor: pointer;
    display: inline-flex;
    inset-block-start: var(--spacing-lg);
    inset-inline-end: var(--spacing-lg);
    justify-content: center;
    min-block-size: var(--touch-target-min);
    min-inline-size: var(--touch-target-min);

    /* Top-right corner of the card, level with the label */
    position: absolute;
  }

  .save:hover,
  .save.saved {
    border-color: var(--color-accent);
    color: var(--color-accent);
  }

  .deadline {
    color: var(--color-text-secondary);
    font-size: var(--font-size-base);
    margin: 0;
  }

  @media (min-width: 768px) {
    .hero { padding: var(--spacing-xl); }

    .save {
      inset-block-start: var(--spacing-xl);
      inset-inline-end: var(--spacing-xl);
    }
    .light-text { display: inline; }
  }

  /* Date next to the title only when the hero itself is wide enough (it sits beside
     the filter sidebar from 1024px, so the viewport width says little). */
  @container (min-width: 700px) {
    .main {
      align-items: flex-end;
      flex-direction: row;
      gap: var(--spacing-2xl);
    }

    /* A fixed width that fits the widest date in nl/fr/en (two-digit day, longest month and
       weekday, e.g. "28 septembre / dimanche"), so the title never moves. The date stays packed
       to the start; e2e/specs/calendar.spec.ts checks every date fits. */
    .date { flex: 0 0 300px; }
    .day { font-size: 128px; }
    .title { font-size: 48px; }
  }

  @container (min-width: 480px) {
    .register, .opens {
      flex: 0 0 auto;
      padding-inline: var(--spacing-xl);
    }
  }
</style>
