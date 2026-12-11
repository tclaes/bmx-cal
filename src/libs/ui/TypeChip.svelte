<script lang="ts">
  import { getTypeStyle, type TypeStyleSource } from '@shared/utils';
  import TypeLabel from './TypeLabel.svelte';

  interface Props {
    /** Event type name ("European Cup") or code ("EC"). */
    type?: string | null | undefined;
    /** The event type with its database color and code; wins over `type` for look and code. */
    eventType?: TypeStyleSource | null | undefined;
    /** Overrides the text (e.g. "ALL"); a label without a type renders no plate. */
    label?: string;
    count?: number | null;
    /** off = not selected, on = selected, partial = some of its items selected. */
    state?: 'off' | 'on' | 'partial';
    title?: string | undefined;
    onclick?: (event: MouseEvent) => void;
  }

  let {
    type = '',
    eventType = undefined,
    label = '',
    count = null,
    state = 'off',
    title = undefined,
    onclick
  }: Props = $props();

  let style = $derived(getTypeStyle(eventType ?? { name: type ?? '' }));
  let name = $derived((eventType?.name ?? type ?? '').trim());
  let hasType = $derived(!!name);
  /* Types with a plate of their own show only the plate, labelled with the full name; others add the name as text. */
  let known = $derived(hasType && !label && style.key !== 'unknown');
  let text = $derived(label || (known ? '' : name));
  let pressed = $derived((state === 'on' ? 'true' : state === 'partial' ? 'mixed' : 'false') as 'true' | 'mixed' | 'false');
</script>

<button
  type="button"
  class="chip"
  class:on={state === 'on'}
  class:partial={state === 'partial'}
  class:plain={!hasType}
  aria-pressed={pressed}
  title={title ?? (eventType?.name || type || undefined)}
  {onclick}
>
  {#if hasType && known}
    <span class="plate" role="img" aria-label={name}><TypeLabel {eventType} {type} size="sm" title={null} /></span>
  {:else if hasType}
    <span class="plate" aria-hidden="true"><TypeLabel {eventType} {type} size="sm" title={null} /></span>
  {/if}
  {#if text}<span class="text">{text}</span>{/if}
  {#if count !== null}<span class="count">{count}</span>{/if}
  {#if state === 'on'}
    <svg class="mark" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M2 6L5 9L10 3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  {:else if state === 'partial'}
    <svg class="mark" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M2 6H10" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
    </svg>
  {/if}
</button>

<style>
  .chip {
    display: inline-flex;
    align-items: center;
    gap: var(--spacing-xs);
    min-block-size: var(--touch-target-min);
    padding-inline: var(--spacing-md);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
    background-color: transparent;
    color: var(--color-text-primary);
    font-family: var(--font-family-heading);
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-bold);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    cursor: pointer;
  }

  .chip:hover { border-color: var(--color-primary); }

  .chip.on,
  .chip.partial {
    border-color: var(--color-primary);
    background-color: var(--color-primary-light);
  }

  .chip.plain.on {
    background-color: var(--color-primary);
    color: var(--color-text-on-accent);
  }

  .plate { display: inline-flex; }

  .count {
    padding-inline: var(--spacing-xs);
    border-radius: var(--border-radius-full);
    background-color: var(--color-bg-secondary);
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
  }

  .mark { color: var(--color-primary-hover); }
  .chip.plain.on .mark { color: inherit; }
</style>
