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
    <svelte:element this={`h${headingLevel}`} class="title"><a class="row-link" href={view.href} {onclick}>{view.title}</a></svelte:element>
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
    /* Narrow row: room the title leaves for the type plate and for the save star, a touch
       target pulled spacing-sm outward. The plate is 3.7em wide at 0.875rem (TypeLabel md),
       a size of the plate's shape, not a design token, like the wide row's type column. */
    --row-type-width: 3.25rem;
    --row-star-space: calc(var(--touch-target-min) - var(--spacing-sm));

    container-type: inline-size;
    padding-block: var(--spacing-md);
    position: relative;
  }

  .inner {
    column-gap: var(--spacing-md);
    display: grid;
    grid-template-columns: 3.5rem 1.25rem minmax(0, 1fr);
    grid-template-rows: auto 1fr;
  }

  .when {
    align-items: center;
    display: flex;
    flex-direction: column;
    font-family: var(--font-family-heading);
    font-style: italic;
    font-weight: var(--font-weight-bold);
    gap: var(--spacing-xs);
    grid-column: 1;
    grid-row: 1;
    line-height: 1;
    text-transform: uppercase;
  }

  /* Narrow row: the type label sits in the top-right corner of the content column, left of
     the save star when there is one. It shares the title's cell; the title keeps it clear. */
  .type {
    display: inline-flex;
    grid-column: 3;
    grid-row: 1;
    place-self: start end;
  }

  .has-save .type {
    /* The star is a touch target pulled spacing-sm past the content edge */
    margin-inline-end: var(--row-star-space);
  }

  .rail {
    display: flex;
    grid-column: 2;
    grid-row: 1 / 3;
    justify-content: center;
    position: relative;
  }

  .content {
    grid-column: 3;
    grid-row: 1 / 3;
    min-inline-size: 0;
    position: relative;
  }

  .deadline {
    color: var(--color-primary-hover);
    font-weight: var(--font-weight-medium);
  }

  .day {
    color: var(--color-text-primary);
    font-size: var(--font-size-3xl);
  }

  .month {
    color: var(--color-primary-hover);
    font-size: var(--font-size-sm);
    letter-spacing: 0.08em;
  }

  /* Timeline: a vertical line through the dots of consecutive rows */

  .rail::before {
    background-color: var(--color-border);
    content: '';
    inline-size: 3px;
    inset-block: calc(var(--spacing-md) * -1);
    position: absolute;
  }

  .dot {
    background-color: var(--color-bg-primary);
    block-size: 14px;
    border: 3px solid var(--race-unknown-ring);
    border-radius: var(--border-radius-full);
    inline-size: 14px;
    margin-block-start: var(--spacing-xs);
    position: relative;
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
    align-items: center;
    border-radius: var(--border-radius-md);
    color: var(--color-text-secondary);
    cursor: pointer;
    display: inline-flex;
    inset-block-start: calc((var(--touch-target-min) - 1.5em) / -2);
    inset-inline-end: calc(var(--spacing-sm) * -1);
    justify-content: center;
    min-block-size: var(--touch-target-min);
    min-inline-size: var(--touch-target-min);
    position: absolute;
    z-index: 1;
  }

  .save:hover { color: var(--color-accent); }
  .save.saved { color: var(--color-accent); }

  .title {
    font-family: var(--font-family-heading);
    font-size: clamp(var(--font-size-xl), 5.5vw, var(--font-size-2xl));
    font-weight: var(--font-weight-bold);
    hyphens: auto;
    line-height: var(--line-height-tight);
    margin: 0;
    overflow-wrap: break-word;
    padding-inline-end: calc(var(--row-type-width) + var(--spacing-xs));
  }

  .row-link {
    color: var(--color-text-primary);
    text-decoration: none;
  }

  /* Stretched link: the whole row is the click target */
  .row-link::after {
    content: '';
    inset: 0;
    position: absolute;
  }

  .row-link:focus-visible::after {
    border-radius: var(--border-radius-md);
    outline: 2px solid var(--color-primary-hover);
    outline-offset: -2px;
  }

  .race-row:hover .title {
    color: var(--color-primary-hover);
  }

  .meta {
    color: var(--color-text-secondary);
    font-size: var(--font-size-base);
    margin: var(--spacing-xs) 0 0;
  }

  .status {
    align-items: center;
    color: var(--color-text-secondary);
    display: flex;
    font-size: var(--font-size-sm);
    gap: var(--spacing-sm);
    margin-block-start: var(--spacing-sm);
  }

  .status-label {
    font-weight: var(--font-weight-medium);
  }

  .action {
    margin-block-start: var(--spacing-sm);
    position: relative;
    z-index: 1;
  }

  .register {
    align-items: center;
    background-color: var(--color-accent);
    border-radius: var(--border-radius-md);
    color: var(--color-text-on-accent);
    display: flex;
    font-family: var(--font-family-heading);
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-bold);
    justify-content: center;
    letter-spacing: 0.06em;
    min-block-size: var(--touch-target-min);
    padding-inline: var(--spacing-md);
    text-decoration: none;
    text-transform: uppercase;
  }

  .register:hover {
    background-color: var(--color-accent-hover);
  }

  .livestream {
    align-items: center;
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
    color: var(--color-text-primary);
    display: flex;
    font-weight: var(--font-weight-semibold);
    justify-content: center;
    min-block-size: var(--touch-target-min);
    padding-inline: var(--spacing-md);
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
      align-items: center;
      column-gap: var(--spacing-md);

      /* Fixed type and action columns keep the labels aligned across rows */
      grid-template-columns: 3.5rem 1.25rem minmax(10rem, 1fr) auto 3.5rem 12rem;
      grid-template-rows: auto auto;
      min-block-size: 4.5rem;
    }

    .has-save .inner {
      grid-template-columns: 3.5rem 1.25rem minmax(10rem, 1fr) auto 3.5rem 12rem var(--touch-target-min);
    }

    .inner::after {
      align-self: end;
      background-color: var(--color-border-light);
      block-size: 1px;
      content: '';
      grid-column: 3 / -1;
      grid-row: 2;
      pointer-events: none;
      transform: translateY(var(--spacing-md));
    }

    .content {
      display: contents;
    }

    .when {
      align-self: center;
      grid-row: 1 / 3;
    }

    .rail {
      align-items: center;
      align-self: stretch;
      grid-column: 2;
      grid-row: 1 / 3;
    }

    .dot {
      margin-block-start: 0;
    }

    .title {
      align-self: end;
      grid-column: 3;
      grid-row: 1;
    }

    .title,
    .has-save .title {
      padding-inline-end: 0;
    }

    .meta {
      align-self: start;
      grid-column: 3;
      grid-row: 2;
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
      margin-inline-end: 0;
      place-self: center center;
    }

    /* Next to a register button the deadline text is enough, as in the design */
    .status:not(.alone) :global(.start-light) {
      display: none;
    }

    .status.alone {
      grid-column: 6;
    }

    .status.alone.soon {
      border: 1px dashed var(--color-border);
      border-radius: var(--border-radius-md);
      min-block-size: var(--touch-target-min);
      padding-inline: var(--spacing-md);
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
      grid-column: 7;
      grid-row: 1 / 3;
      inset: auto;
      position: relative;
    }
  }
</style>
