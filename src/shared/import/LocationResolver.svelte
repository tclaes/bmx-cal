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
    background: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
    padding: var(--spacing-md);
  }

  .resolution-notice {
    align-items: center;
    color: var(--color-text-secondary);
    display: flex;
    font-size: var(--font-size-sm);
    gap: var(--spacing-xs);
  }

  .resolution-notice-icon {
    align-items: center;
    background: var(--color-warning);
    border-radius: 50%;
    color: var(--color-text-on-accent);
    display: inline-flex;
    flex-shrink: 0;
    font-size: 12px;
    font-weight: bold;
    height: 20px;
    justify-content: center;
    width: 20px;
  }

  .resolution-tabs {
    display: flex;
    gap: var(--spacing-xs);
  }

  .resolution-tab {
    background-color: var(--color-bg-primary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
    color: var(--color-text-secondary);
    cursor: pointer;
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-medium);
    padding: var(--spacing-xxs) var(--spacing-sm);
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
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
    margin: 0;
  }

  .create-fields {
    display: grid;
    gap: var(--spacing-sm);
    grid-template-columns: 1fr 1fr;
  }

  .maps-preview {
    background-color: var(--color-bg-primary);
    border-radius: var(--border-radius-sm);
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
    padding: var(--spacing-sm);
  }

  .maps-preview-label {
    color: var(--color-text-secondary);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
  }

  .maps-link {
    color: var(--color-primary);
    font-size: var(--font-size-xs);
    text-decoration: underline;
    word-break: break-all;
  }

  .maps-confirmed {
    color: var(--color-success);
    font-size: var(--font-size-xs);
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
