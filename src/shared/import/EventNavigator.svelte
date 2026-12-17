<script lang="ts">
  import { Button } from '@ui';
  import type { ImportSession } from './import-session.svelte';

  let { session }: { session: ImportSession } = $props();
</script>

<div class="event-nav-dots">
  {#each session.parsedEvents as _, i}
    <button
      class="nav-dot"
      class:active={i === session.currentEventIndex}
      class:done={session.isComplete(i)}
      aria-current={i === session.currentEventIndex ? 'step' : undefined}
      onclick={() => session.goToEvent(i)}
      aria-label="Go to event {i + 1}"
    >
      {i + 1}
    </button>
  {/each}
</div>

{#if session.undecidedMatches > 0}
  <p class="match-hint">
    {session.undecidedMatches} possible {session.undecidedMatches === 1 ? 'duplicate needs' : 'duplicates need'} a choice before you can continue.
  </p>
{/if}

<div class="editor-actions">
  <Button variant="ghost" size="md" onclick={() => session.prevEvent()} disabled={session.currentEventIndex === 0}>
    Previous
  </Button>
  {#if session.currentEventIndex < session.parsedEvents.length - 1}
    <Button variant="primary" size="md" onclick={() => session.nextEvent()}>
      Next Event
    </Button>
  {:else}
    <Button
      variant="primary"
      size="md"
      onclick={() => session.proceedToConfirm()}
      disabled={!session.canProceedToConfirm}
    >
      Review & Confirm
    </Button>
  {/if}
</div>

<style>
  /* Navigation dots */
  .event-nav-dots {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-sm);
    justify-content: center;
    padding: var(--spacing-xs) 0;
  }

  .nav-dot {
    align-items: center;
    background: var(--color-bg-primary);
    border: 1px solid var(--color-border);
    border-radius: 50%;
    color: var(--color-text-muted);
    cursor: pointer;
    display: flex;
    flex-shrink: 0;
    font-size: 11px;
    font-weight: var(--font-weight-medium);
    height: 28px;
    justify-content: center;
    transition: all 0.15s ease;
    width: 28px;
  }

  .nav-dot:hover {
    border-color: var(--color-primary);
    color: var(--color-primary);
  }

  .nav-dot.active {
    background: var(--color-primary);
    border-color: var(--color-primary);
    color: var(--color-text-on-accent);
  }

  .nav-dot.done {
    border-color: var(--color-success);
    color: var(--color-success);
  }

  .nav-dot.done.active {
    background: var(--color-success);
    color: var(--color-text-on-accent);
  }

  .editor-actions {
    display: flex;
    gap: var(--spacing-md);
    justify-content: space-between;
    margin-top: var(--spacing-xs);
  }

  .match-hint {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin: 0;
  }

  @media (max-width: 640px) {
    .editor-actions {
      flex-direction: column-reverse;
    }
  }
</style>
