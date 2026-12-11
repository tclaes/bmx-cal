<script lang="ts">
  import { Button, Input, Select } from '@ui';
  import type { NewLocationField, ResolutionAction } from './locations';
  import type { ImportSession } from './import-session.svelte';

  let { session }: { session: ImportSession } = $props();

  const tabs: { action: ResolutionAction; label: string }[] = [
    { action: 'match', label: 'Match existing' },
    { action: 'create', label: 'Create new' },
    { action: 'skip', label: 'Skip' },
  ];

  let text = $derived(session.currentUnknownLocation);
  let resolution = $derived(session.locationResolutions[text]);
  let locationOptions = $derived(session.allLocations.map((loc) => ({ value: loc.id, label: loc.name })));

  function setField(field: NewLocationField, e: Event) {
    session.setCreateLocationField(text, field, (e.currentTarget as HTMLInputElement).value);
  }
</script>

<div class="location-resolution-inline">
  <div class="resolution-notice">
    <span class="resolution-notice-icon">!</span>
    <span>This location was not found in the database. Choose how to handle it.</span>
  </div>

  <div class="resolution-tabs">
    {#each tabs as tab (tab.action)}
      <button
        class="resolution-tab"
        class:active={resolution?.action === tab.action}
        aria-pressed={resolution?.action === tab.action}
        onclick={() => session.setResolutionAction(text, tab.action)}
      >
        {tab.label}
      </button>
    {/each}
  </div>

  {#if resolution?.action === 'match'}
    <Select
      value={resolution.locationId ?? ''}
      options={locationOptions}
      placeholder="Select a location"
      onchange={(e) => session.setMatchLocation(text, e.currentTarget.value)}
    />
  {:else if resolution?.action === 'create'}
    <div class="create-fields">
      <Input label="Location name" value={resolution.newName ?? text} oninput={(e) => setField('newName', e)} />
      <Input label="City" value={resolution.city ?? ''} oninput={(e) => setField('city', e)} />
      <Input label="Address" value={resolution.address ?? ''} oninput={(e) => setField('address', e)} />
      <Input label="Country" value={resolution.country ?? ''} oninput={(e) => setField('country', e)} />
    </div>
    <div class="maps-preview">
      <div class="maps-preview-label">Google Maps link:</div>
      {#if resolution.mapsUrl}
        <a href={resolution.mapsUrl} target="_blank" rel="noopener noreferrer" class="maps-link">
          {resolution.mapsUrl}
        </a>
        {#if resolution.mapsConfirmed}
          <span class="maps-confirmed">Confirmed</span>
        {:else}
          <div class="maps-confirm-actions">
            <Button variant="primary" size="sm" onclick={() => session.confirmMapsUrl(text)}>
              Confirm link
            </Button>
            <Button variant="ghost" size="sm" onclick={() => session.generateMapsUrl(text)}>
              Regenerate
            </Button>
          </div>
        {/if}
      {:else}
        <Button variant="ghost" size="sm" onclick={() => session.generateMapsUrl(text)}>
          Generate Maps link
        </Button>
      {/if}
    </div>
  {:else if resolution?.action === 'skip'}
    <p class="resolution-skip-hint">This event will be imported without a linked location.</p>
  {/if}
</div>

<style>
  /* Location resolution inline */
  .location-resolution-inline {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
    padding: var(--spacing-md);
    background: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
  }

  .resolution-notice {
    display: flex;
    align-items: center;
    gap: var(--spacing-xs);
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
  }

  .resolution-notice-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: var(--color-warning);
    color: var(--color-text-on-accent);
    font-size: 12px;
    font-weight: bold;
    flex-shrink: 0;
  }

  .resolution-tabs {
    display: flex;
    gap: var(--spacing-xs);
  }

  .resolution-tab {
    padding: var(--spacing-xxs) var(--spacing-sm);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-medium);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
    background-color: var(--color-bg-primary);
    color: var(--color-text-secondary);
    cursor: pointer;
    transition: all var(--transition-base);
  }

  .resolution-tab:hover {
    border-color: var(--color-primary);
    color: var(--color-primary);
  }

  .resolution-tab.active {
    background-color: var(--color-primary);
    border-color: var(--color-primary);
    color: var(--color-text-on-accent);
  }

  .resolution-skip-hint {
    font-size: var(--font-size-xs);
    color: var(--color-text-muted);
    margin: 0;
  }

  .create-fields {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--spacing-sm);
  }

  .maps-preview {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
    padding: var(--spacing-sm);
    background-color: var(--color-bg-primary);
    border-radius: var(--border-radius-sm);
  }

  .maps-preview-label {
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-secondary);
  }

  .maps-link {
    font-size: var(--font-size-xs);
    color: var(--color-primary);
    word-break: break-all;
    text-decoration: underline;
  }

  .maps-confirmed {
    font-size: var(--font-size-xs);
    color: var(--color-success);
    font-weight: var(--font-weight-medium);
  }

  .maps-confirm-actions {
    display: flex;
    gap: var(--spacing-xs);
  }

  @media (max-width: 640px) {
    .create-fields {
      grid-template-columns: 1fr;
    }
  }
</style>
