<script lang="ts">
  import { Button } from '@ui';
  import DuplicatePanel from './DuplicatePanel.svelte';
  import EventForm from './EventForm.svelte';
  import EventNavigator from './EventNavigator.svelte';
  import type { ImportSession } from './import-session.svelte';

  let { session }: { session: ImportSession } = $props();
</script>

<div class="editor-container">
  <div class="editor-header">
    <div class="editor-header-left">
      <h3 class="editor-title">Event {session.currentEventIndex + 1} of {session.parsedEvents.length}</h3>
      <span class="progress-pill">{session.completedCount}/{session.parsedEvents.length} complete</span>
    </div>
    <div class="editor-header-actions">
      <Button variant="ghost" size="sm" onclick={() => session.dismissEvent(session.currentEventIndex)} disabled={session.importing}>
        Dismiss event
      </Button>
      <Button variant="ghost" size="sm" onclick={() => session.cancel()} disabled={session.importing}>
        Cancel
      </Button>
    </div>
  </div>

  <div class="progress-bar">
    <div class="progress-bar-fill" style="width: {((session.currentEventIndex + 1) / session.parsedEvents.length) * 100}%"></div>
  </div>

  {#if session.currentEvent?.match}
    <DuplicatePanel
      match={session.currentEvent.match}
      taken={session.takenByOthers}
      onupdate={(existingId) => session.chooseUpdate(existingId)}
      onaddnew={() => session.chooseAddAsNew()}
      onkeep={() => session.dismissEvent(session.currentEventIndex, 'kept')}
    />
  {/if}

  {#if session.currentEvent}
    <EventForm {session} event={session.currentEvent} />
  {/if}

  <EventNavigator {session} />
</div>

<style>
  .editor-container {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
    padding: var(--spacing-lg);
    background-color: var(--color-bg-secondary);
    border-radius: var(--border-radius-lg);
  }

  .editor-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacing-md);
  }

  .editor-header-left {
    display: flex;
    align-items: center;
    gap: var(--spacing-sm);
  }

  .editor-title {
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
    margin: 0;
  }

  .progress-pill {
    font-size: var(--font-size-xs);
    color: var(--color-text-muted);
    background: var(--color-bg-primary);
    border: 1px solid var(--color-border);
    border-radius: 20px;
    padding: var(--spacing-xxs) var(--spacing-sm);
    white-space: nowrap;
  }

  .progress-bar {
    height: 4px;
    background: var(--color-bg-primary);
    border-radius: 2px;
    overflow: hidden;
  }

  .progress-bar-fill {
    height: 100%;
    background: var(--color-primary);
    transition: width 0.3s ease;
  }

  .editor-header-actions {
    display: flex;
    gap: var(--spacing-xs);
  }
</style>
