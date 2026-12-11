<script lang="ts">
  import TypeLabel from './TypeLabel.svelte';
  import StartLight from './StartLight.svelte';
  import { getTypeStyle, canRegister as canRegisterFor, REGISTRATION_STATE } from '@shared/utils';
  import type { RaceView } from '@shared/utils';
  import type { EventWithDetails } from '@types';

  interface Props {
    event: EventWithDetails;
    /** From getRaceView(): date parts, meta line, registration state and the detail href. */
    view: RaceView;
    /** Save (star) control; hidden when saveLabel is empty. Calls `onsave` on click. */
    saved?: boolean;
    saveLabel?: string;
    registerLabel?: string;
    /** Heading level of the race title; use 4 when the rows sit under an h3 group heading. */
    headingLevel?: 3 | 4;
    /** Livestream link, shown while the race is ongoing and both url and label are set. */
    livestreamLabel?: string;
    /** Click on the title link; call preventDefault() to handle navigation yourself. */
    onclick?: (event: MouseEvent) => void;
    onsave?: () => void;
  }

  let {
    event,
    view,
    saved = false,
    saveLabel = '',
    registerLabel = '',
    headingLevel = 3,
    livestreamLabel = '',
    onclick,
    onsave
  }: Props = $props();

  let typeStyle = $derived(getTypeStyle(event.event_type));
  let key = $derived(typeStyle.key);
  let status = $derived(view.status);
  let canRegister = $derived(canRegisterFor(event, status));
  let soon = $derived(status?.state === REGISTRATION_STATE.soon);
  let livestreamUrl = $derived(view.ongoing ? event.livestream_url : null);
</script>

<article class="race-row race-{key}" class:has-save={!!saveLabel} style:--type-color={typeStyle.color}>
  <div class="inner">
  <div class="when">
    {#if view.day}<span class="day">{view.day}</span>{/if}
    {#if view.month}<span class="month">{view.month}</span>{/if}
  </div>
  <span class="type"><TypeLabel eventType={event.event_type} /></span>

  <div class="rail" aria-hidden="true"><span class="dot"></span></div>

  <div class="content">
    <svelte:element this={`h${headingLevel}`} class="title"><a class="row-link" href={view.href} {onclick}>{event.title}</a></svelte:element>
    {#if view.meta}
      <p class="meta">{view.meta}</p>
    {/if}

    {#if saveLabel}
      <button
        type="button"
        class="save"
        class:saved
        aria-pressed={saved}
        aria-label={saveLabel}
        onclick={() => onsave?.()}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2" stroke-linejoin="round">
          <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z" />
        </svg>
      </button>
    {/if}

    {#if status}
      <div class="status" class:alone={!canRegister} class:soon>
        <StartLight state={status.state} label={status.label} />
        {#if soon && view.opensLabel}
          <span class="opens">{view.opensLabel}</span>
        {:else if canRegister && view.deadlineLabel}
          <span class="deadline">{view.deadlineLabel}</span>
        {:else}
          <span class="status-label">{status.label}</span>
        {/if}
      </div>
      {#if canRegister}
        <div class="action">
          <a class="register" href={event.registration_url} target="_blank" rel="noopener noreferrer">{registerLabel}</a>
        </div>
      {/if}
    {/if}

    {#if livestreamUrl && livestreamLabel}
      <div class="action">
        <a class="livestream" href={livestreamUrl} target="_blank" rel="noopener noreferrer">{livestreamLabel}</a>
      </div>
    {/if}
  </div>
  </div>
</article>

<style>
  .race-row {
    position: relative;
    container-type: inline-size;
    padding-block: var(--spacing-md);

    /* Narrow row: room the title leaves for the type label (widest: a three-letter code,
       see getRaceTypeCode) and for the save star, a touch target pulled spacing-sm outward.
       The label width follows its text, not a design token, like the wide row's type column. */
    --row-type-width: 2.75rem;
    --row-star-space: calc(var(--touch-target-min) - var(--spacing-sm));
  }

  .inner {
    display: grid;
    grid-template-columns: 3.5rem 1.25rem minmax(0, 1fr);
    grid-template-rows: auto 1fr;
    column-gap: var(--spacing-md);
  }

  .when {
    grid-column: 1;
    grid-row: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--spacing-xs);
    font-family: var(--font-family-heading);
    font-style: italic;
    font-weight: var(--font-weight-bold);
    text-transform: uppercase;
    line-height: 1;
  }

  /* Narrow row: the type label sits in the top-right corner of the content column, left of
     the save star when there is one. It shares the title's cell; the title keeps it clear. */
  .type {
    grid-column: 3;
    grid-row: 1;
    display: inline-flex;
    place-self: start end;
  }

  .has-save .type {
    /* The star is a touch target pulled spacing-sm past the content edge */
    margin-inline-end: var(--row-star-space);
  }

  .rail {
    grid-column: 2;
    grid-row: 1 / 3;
    position: relative;
    display: flex;
    justify-content: center;
  }

  .content {
    grid-column: 3;
    grid-row: 1 / 3;
    position: relative;
    min-inline-size: 0;
  }

  .deadline {
    color: var(--color-primary-hover);
    font-weight: var(--font-weight-medium);
  }

  .day {
    font-size: var(--font-size-3xl);
    color: var(--color-text-primary);
  }

  .month {
    font-size: var(--font-size-sm);
    letter-spacing: 0.08em;
    color: var(--color-primary-hover);
  }

  /* Timeline: a vertical line through the dots of consecutive rows */

  .rail::before {
    content: '';
    position: absolute;
    inset-block: calc(var(--spacing-md) * -1);
    inline-size: 3px;
    background-color: var(--color-border);
  }

  .dot {
    position: relative;
    margin-block-start: var(--spacing-xs);
    inline-size: 14px;
    block-size: 14px;
    border-radius: var(--border-radius-full);
    border: 3px solid var(--race-unknown-ring);
    background-color: var(--color-bg-primary);
  }

  .race-custom .dot { border-color: var(--type-color); }
  .race-cv .dot { border-color: var(--race-cv-ring); }
  .race-tc .dot { border-color: var(--race-tc-ring); }
  .race-cw .dot { border-color: var(--race-cw-ring); }
  .race-3nc .dot { border-color: var(--race-3nc-ring); }
  .race-ec .dot { border-color: var(--race-ec-ring); }
  .race-wc .dot { border-color: var(--race-wc-ring); }

  .has-save .title {
    padding-inline-end: calc(var(--row-type-width) + var(--row-star-space) + var(--spacing-xs));
  }

  /* Above the stretched link so it never opens the detail page */
  .save {
    position: absolute;
    z-index: 1;
    inset-block-start: calc((var(--touch-target-min) - 1.5em) / -2);
    inset-inline-end: calc(var(--spacing-sm) * -1);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-inline-size: var(--touch-target-min);
    min-block-size: var(--touch-target-min);
    color: var(--color-text-secondary);
    cursor: pointer;
    border-radius: var(--border-radius-md);
  }

  .save:hover { color: var(--color-accent); }
  .save.saved { color: var(--color-accent); }

  .title {
    margin: 0;
    padding-inline-end: calc(var(--row-type-width) + var(--spacing-xs));
    font-family: var(--font-family-heading);
    font-size: clamp(var(--font-size-xl), 5.5vw, var(--font-size-2xl));
    font-weight: var(--font-weight-bold);
    line-height: var(--line-height-tight);
    overflow-wrap: break-word;
    hyphens: auto;
  }

  .row-link {
    color: var(--color-text-primary);
    text-decoration: none;
  }

  /* Stretched link: the whole row is the click target */
  .row-link::after {
    content: '';
    position: absolute;
    inset: 0;
  }

  .row-link:focus-visible::after {
    outline: 2px solid var(--color-primary-hover);
    outline-offset: -2px;
    border-radius: var(--border-radius-md);
  }

  .race-row:hover .title {
    color: var(--color-primary-hover);
  }

  .meta {
    margin: var(--spacing-xs) 0 0;
    font-size: var(--font-size-base);
    color: var(--color-text-secondary);
  }

  .status {
    display: flex;
    align-items: center;
    gap: var(--spacing-sm);
    margin-block-start: var(--spacing-sm);
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
  }

  .status-label {
    font-weight: var(--font-weight-medium);
  }

  .action {
    position: relative;
    z-index: 1;
    margin-block-start: var(--spacing-sm);
  }

  .register {
    display: flex;
    align-items: center;
    justify-content: center;
    min-block-size: var(--touch-target-min);
    padding-inline: var(--spacing-md);
    border-radius: var(--border-radius-md);
    background-color: var(--color-accent);
    color: var(--color-text-on-accent);
    font-family: var(--font-family-heading);
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-bold);
    letter-spacing: 0.06em;
    text-decoration: none;
    text-transform: uppercase;
  }

  .register:hover {
    background-color: var(--color-accent-hover);
  }

  .livestream {
    display: flex;
    align-items: center;
    justify-content: center;
    min-block-size: var(--touch-target-min);
    padding-inline: var(--spacing-md);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
    color: var(--color-text-primary);
    font-weight: var(--font-weight-semibold);
    text-decoration: none;
  }

  .livestream:hover {
    border-color: var(--color-primary);
    color: var(--color-primary-hover);
  }

  /* Wide rows (desktop list, tablet full width): everything on one line, as in the
     desktop design. Driven by the row's own width, so narrow cards keep the stacked layout. */
  @container (min-width: 760px) {
    .inner {
      /* Fixed type and action columns keep the labels aligned across rows */
      grid-template-columns: 3.5rem 1.25rem minmax(10rem, 1fr) auto 3.5rem 12rem;
      grid-template-rows: auto auto;
      column-gap: var(--spacing-md);
      align-items: center;
      min-block-size: 4.5rem;
    }

    .has-save .inner {
      grid-template-columns: 3.5rem 1.25rem minmax(10rem, 1fr) auto 3.5rem 12rem var(--touch-target-min);
    }

    .inner::after {
      content: '';
      grid-column: 3 / -1;
      grid-row: 2;
      align-self: end;
      block-size: 1px;
      background-color: var(--color-border-light);
      transform: translateY(var(--spacing-md));
      pointer-events: none;
    }

    .content {
      display: contents;
    }

    .when {
      grid-row: 1 / 3;
      align-self: center;
    }

    .rail {
      grid-column: 2;
      grid-row: 1 / 3;
      align-self: stretch;
      align-items: center;
    }

    .dot {
      margin-block-start: 0;
    }

    .title {
      grid-column: 3;
      grid-row: 1;
      align-self: end;
    }

    .title,
    .has-save .title {
      padding-inline-end: 0;
    }

    .meta {
      grid-column: 3;
      grid-row: 2;
      align-self: start;
      margin-block-start: 0;
    }

    .status {
      grid-column: 4;
      grid-row: 1 / 3;
      justify-self: end;
      margin-block-start: 0;
      white-space: nowrap;
    }

    .type,
    .has-save .type {
      grid-column: 5;
      grid-row: 1 / 3;
      place-self: center center;
      margin-inline-end: 0;
    }

    /* Next to a register button the deadline text is enough, as in the design */
    .status:not(.alone) :global(.start-light) {
      display: none;
    }

    .status.alone {
      grid-column: 6;
    }

    .status.alone.soon {
      min-block-size: var(--touch-target-min);
      padding-inline: var(--spacing-md);
      border: 1px dashed var(--color-border);
      border-radius: var(--border-radius-md);
    }

    .action {
      grid-column: 6;
      grid-row: 1 / 3;
      justify-self: end;
      margin-block-start: 0;
    }

    .register,
    .livestream {
      padding-inline: var(--spacing-lg);
    }

    .save {
      position: relative;
      inset: auto;
      grid-column: 7;
      grid-row: 1 / 3;
    }
  }
</style>
