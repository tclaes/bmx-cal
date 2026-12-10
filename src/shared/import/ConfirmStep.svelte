<script lang="ts">
  import { Alert, Button } from '@ui';
  import { eventTypeName } from './event-types';
  import { listedLocation, resolutionSummary } from './locations';
  import { matchSummary } from './review';
  import type { ImportSession } from './import-session.svelte';

  let { session }: { session: ImportSession } = $props();
</script>

<div class="confirm-container">
  <h3 class="confirm-title">Confirm Import</h3>
  <p class="confirm-hint">
    Review the details below. Click any event to edit it, or click "Import Events" to finalize.
  </p>

  <div class="confirm-summary">
    <div class="confirm-summary-row">
      <span class="confirm-label">File:</span>
      <span>{session.selectedFile?.name}</span>
    </div>
    <div class="confirm-summary-row">
      <span class="confirm-label">Events:</span>
      <span>{session.parsedEvents.length}</span>
    </div>
    <div class="confirm-summary-row">
      <span class="confirm-label">Team:</span>
      <span>{session.teamName}</span>
    </div>
  </div>

  <div class="confirm-events">
    {#each session.parsedEvents as event, i}
      {@const locationText = event.location?.trim() ?? ''}
      {@const listed = listedLocation(locationText, session.unknownLocations)}
      <div class="confirm-event-item">
        <button class="confirm-event-row" onclick={() => session.jumpToEvent(i)}>
          <span class="confirm-event-main">
            <strong class="confirm-event-title">{event.title}</strong>
            <span class="confirm-event-date">{event.date}{#if event.end_date} – {event.end_date}{/if}</span>
            <span class="confirm-event-details">
              <span class="confirm-detail-label">Type:</span> {eventTypeName(session.allEventTypes, event.event_type_id)}
              <span class="confirm-detail-sep" aria-hidden="true">·</span>
              <span class="confirm-detail-label">Location:</span> {event.location || 'TBD'}
              {#if listed}
                ({resolutionSummary(listed, session.locationResolutions[listed], session.allLocations)})
              {/if}
            </span>
            {#if event.match}
              <span class="confirm-event-match" class:undecided={!event.match.decision}>{matchSummary(event)}</span>
            {/if}
          </span>
          <span class="confirm-edit-hint">Edit</span>
        </button>
        <Button variant="ghost" size="sm" disabled={session.importing} onclick={() => session.dismissEvent(i)}>
          Dismiss
        </Button>
      </div>
    {/each}
  </div>

  {#if session.hasUnconfirmedMaps}
    <Alert type="warning" message="Some Google Maps links need confirmation before importing." />
  {/if}

  <div class="preview-actions">
    <Button variant="primary" size="md" disabled={!session.canImport} onclick={() => session.handleImport()}>
      {session.importing ? 'Importing...' : 'Import Events'}
    </Button>
    <Button variant="ghost" size="md" disabled={session.importing} onclick={() => session.backToEdit()}>
      Back
    </Button>
  </div>
</div>

<style>
  /* Confirm step */
  .confirm-container {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
    padding: var(--spacing-lg);
    background-color: var(--color-bg-secondary);
    border-radius: var(--border-radius-lg);
  }

  .confirm-title {
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
    margin: 0;
  }

  .confirm-hint {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
    margin: 0;
  }

  .confirm-summary {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
    padding: var(--spacing-md);
    background-color: var(--color-bg-primary);
    border-radius: var(--border-radius-md);
  }

  .confirm-summary-row {
    display: flex;
    gap: var(--spacing-sm);
    font-size: var(--font-size-sm);
  }

  .confirm-label {
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-secondary);
    min-width: 80px;
  }

  .confirm-events {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
    max-height: 400px;
    overflow-y: auto;
  }

  .confirm-event-item {
    display: flex;
    align-items: center;
    gap: var(--spacing-sm);
  }

  .confirm-event-match {
    color: var(--color-warning);
    font-size: var(--font-size-xs);
  }

  .confirm-event-match:not(.undecided) {
    color: var(--color-text-secondary);
  }

  /* A <button>: set font and colour explicitly, buttons don't inherit them. */
  .confirm-event-row {
    flex: 1;
    min-width: 0;
    padding: var(--spacing-sm) var(--spacing-md);
    font: inherit;
    font-size: var(--font-size-sm);
    color: var(--color-text-primary);
    background-color: var(--color-bg-primary);
    border-radius: var(--border-radius-md);
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--spacing-md);
    border: 1px solid transparent;
    cursor: pointer;
    transition: border-color 0.15s ease;
    text-align: left;
    width: 100%;
  }

  .confirm-event-row:hover {
    border-color: var(--color-primary);
  }

  .confirm-event-main {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xxs);
  }

  .confirm-event-date {
    color: var(--color-text-secondary);
    font-size: var(--font-size-xs);
  }

  .confirm-event-title {
    color: var(--color-text-primary);
  }

  .confirm-event-details {
    color: var(--color-text-secondary);
    font-size: var(--font-size-xs);
  }

  .confirm-detail-sep {
    color: var(--color-text-muted);
    margin-inline: var(--spacing-xxs);
  }

  .confirm-detail-label {
    color: var(--color-text-muted);
  }

  .confirm-edit-hint {
    font-size: var(--font-size-xs);
    color: var(--color-primary);
    font-weight: var(--font-weight-medium);
    white-space: nowrap;
  }

  .preview-actions {
    display: flex;
    gap: var(--spacing-md);
    margin-top: var(--spacing-md);
  }
</style>
