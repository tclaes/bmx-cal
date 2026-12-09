<script lang="ts">
  import { Button } from '@ui';
  import type { ExistingEventLite, ImportMatch } from '@types';

  interface Props {
    match: ImportMatch;
    /** Existing events another parsed event already updates. */
    taken?: ReadonlySet<string>;
    onupdate: (existingId: string) => void;
    onaddnew: () => void;
    onkeep: () => void;
  }

  let { match, taken = new Set(), onupdate, onaddnew, onkeep }: Props = $props();

  const dates = (e: ExistingEventLite) => (e.end_date && e.end_date !== e.date ? `${e.date} – ${e.end_date}` : e.date);

  let single = $derived(match.candidates.length === 1);
  let chosen = $derived(match.candidates.find(c => c.id === match.matchId));
</script>

<section class="duplicate-panel" aria-labelledby="duplicate-panel-title">
  <h4 id="duplicate-panel-title" class="panel-title">Possible duplicate</h4>
  <p class="panel-hint">
    {single ? 'This event looks like an event that already exists.' : 'This event looks like events that already exist.'}
    Is it the same event?
  </p>

  <ul class="candidates">
    {#each match.candidates as candidate (candidate.id)}
      <li class="candidate" class:chosen={match.decision === 'update' && match.matchId === candidate.id}>
        <span class="candidate-main">
          <strong>{candidate.title}</strong>
          <span class="candidate-meta">{dates(candidate)}{#if candidate.location} · {candidate.location}{/if}</span>
        </span>
        <Button
          variant={match.decision === 'update' && match.matchId === candidate.id ? 'primary' : 'secondary'}
          size="sm"
          disabled={taken.has(candidate.id)}
          onclick={() => onupdate(candidate.id)}
        >
          {taken.has(candidate.id) ? 'Updated by another event' : single ? 'Update existing event' : 'Update this event'}
        </Button>
      </li>
    {/each}
  </ul>

  <div class="panel-actions">
    <Button variant={match.decision === 'new' ? 'primary' : 'secondary'} size="sm" onclick={onaddnew}>
      Add as new event
    </Button>
    <Button variant="ghost" size="sm" onclick={onkeep}>Keep existing, skip this one</Button>
  </div>

  <p class="panel-status" aria-live="polite">
    {#if match.decision === 'update' && chosen}
      Will update "{chosen.title}" ({dates(chosen)}).
    {:else if match.decision === 'new'}
      Will be added as a new event.
    {:else}
      Choose what to do before continuing.
    {/if}
  </p>
</section>

<style>
  .duplicate-panel {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
    padding: var(--spacing-md);
    border: 1px solid var(--color-warning);
    border-radius: var(--border-radius-md);
    background-color: var(--color-bg-primary);
  }

  .panel-title {
    margin: 0;
    color: var(--color-text-primary);
  }

  .panel-hint,
  .panel-status {
    margin: 0;
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
  }

  .candidates {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
  }

  .candidate {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacing-md);
    padding: var(--spacing-sm);
    border: 1px solid transparent;
    border-radius: var(--border-radius-md);
    color: var(--color-text-primary);
    font-size: var(--font-size-sm);
  }

  .candidate.chosen {
    border-color: var(--color-primary);
  }

  .candidate-main {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xxs);
    min-width: 0;
  }

  .candidate-meta {
    color: var(--color-text-secondary);
    font-size: var(--font-size-xs);
  }

  .panel-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-sm);
  }

  @media (max-width: 640px) {
    .candidate {
      flex-direction: column;
      align-items: stretch;
    }
  }
</style>
