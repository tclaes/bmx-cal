<script lang="ts">
  import { Button } from '@ui';
  import type { ExistingEventLite, ParsedEvent } from '@types';

  export interface SkippedDuplicate {
    event: ParsedEvent;
    existing: ExistingEventLite;
  }

  export interface DismissedEvent {
    event: ParsedEvent;
    /** Where the event sat in the list, so a restore puts it back there. */
    index: number;
    reason: 'dismissed' | 'kept';
  }

  interface Props {
    skipped: SkippedDuplicate[];
    dismissed: DismissedEvent[];
    onrestore: (dismissedIndex: number) => void;
  }

  let { skipped, dismissed, onrestore }: Props = $props();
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
          <Button variant="secondary" size="sm" onclick={() => onrestore(i)}>Restore</Button>
        </li>
      {/each}
    </ul>
  </details>
{/if}

<style>
  .review-list {
    padding: var(--spacing-sm) var(--spacing-md);
    border-radius: var(--border-radius-md);
    background-color: var(--color-bg-primary);
    color: var(--color-text-primary);
    font-size: var(--font-size-sm);
  }

  summary {
    cursor: pointer;
    font-weight: var(--font-weight-medium);
    min-height: 44px;
    display: flex;
    align-items: center;
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
  }

  .review-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacing-md);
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
