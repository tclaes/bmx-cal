<script lang="ts">
  import { Button } from '@ui';
  import type { ExistingEventLite, ParsedEvent } from '@types';

  export interface SkippedDuplicate {
    event: ParsedEvent;
    existing: ExistingEventLite;
  }

  export interface DismissedEvent {
    event: ParsedEvent;
    reason: 'dismissed' | 'kept';
  }

  interface Props {
    skipped: SkippedDuplicate[];
    dismissed: DismissedEvent[];
    onrestore: (dismissedIndex: number) => void;
    disabled?: boolean;
  }

  let { skipped, dismissed, onrestore, disabled = false }: Props = $props();
</script>

{#if skipped.length > 0}
  <details class="review-list">
    <summary>{skipped.length} existing {skipped.length === 1 ? 'event' : 'events'} skipped</summary>
    <ul>
      {#each skipped as item, i (i)}
        <li class="review-item">
          <span class="item-main">
            <strong>{item.event.title}</strong>
            <span class="item-meta">{item.event.date} · already in the calendar as "{item.existing.title}"</span>
          </span>
        </li>
      {/each}
    </ul>
  </details>
{/if}

{#if dismissed.length > 0}
  <details class="review-list">
    <summary>Dismissed ({dismissed.length})</summary>
    <ul>
      {#each dismissed as item, i (i)}
        <li class="review-item">
          <span class="item-main">
            <strong>{item.event.title}</strong>
            <span class="item-meta">
              {item.event.date} · {item.reason === 'kept' ? 'existing event kept' : 'not imported'}
            </span>
          </span>
          <Button variant="secondary" size="sm" {disabled} onclick={() => onrestore(i)}>Restore</Button>
        </li>
      {/each}
    </ul>
  </details>
{/if}

<style>
  .review-list {
    background-color: var(--color-bg-primary);
    border-radius: var(--border-radius-md);
    color: var(--color-text-primary);
    font-size: var(--font-size-sm);
    padding: var(--spacing-sm) var(--spacing-md);
  }

  summary {
    align-items: center;
    cursor: pointer;
    display: flex;
    font-weight: var(--font-weight-medium);
    min-height: 44px;
  }

  ul {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .review-item {
    align-items: center;
    display: flex;
    gap: var(--spacing-md);
    justify-content: space-between;
  }

  .item-main {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xxs);
    min-width: 0;
  }

  .item-meta {
    color: var(--color-text-secondary);
    font-size: var(--font-size-xs);
  }
</style>
