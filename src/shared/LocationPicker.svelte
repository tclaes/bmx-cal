<script lang="ts">
  import { toUserMessage } from '@shared/utils';
  import type { Location } from '@types';
  import { EventsService } from '@core/services';
  import Input from '@ui/Input.svelte';
  import Button from '@ui/Button.svelte';
  import Alert from '@ui/Alert.svelte';

  interface Props {
    locations?: Location[];
    selectedLocationId?: string;
    selectedLocationLabel?: string;
    required?: boolean;
    onchange?: (change: { locationId: string; locationLabel: string }) => void;
    onlocationsupdated?: (locations: Location[]) => void;
  }

  let {
    locations = $bindable([]),
    selectedLocationId = $bindable(''),
    selectedLocationLabel = $bindable(''),
    required = false,
    onchange,
    onlocationsupdated
  }: Props = $props();

  let showAddLocation = $state(false);
  let newLocationName = $state('');
  let newLocationCity = $state('');
  let newLocationAddress = $state('');
  let newLocationCountry = $state('Belgium');
  let savingLocation = $state(false);
  let locationError = $state('');

  function locationLabel(loc: Location) {
    return loc.city ? `${loc.name}, ${loc.city}` : loc.name;
  }

  function handleLocationSelect(e: Event) {
    const val = (e.target as HTMLSelectElement).value;
    if (val === '__new__') {
      showAddLocation = true;
      selectedLocationId = '';
      selectedLocationLabel = '';
      onchange?.({ locationId: '', locationLabel: '' });
      return;
    }
    showAddLocation = false;
    const loc = locations.find(l => l.id === val);
    selectedLocationId = val;
    selectedLocationLabel = loc ? locationLabel(loc) : '';
    onchange?.({ locationId: val, locationLabel: selectedLocationLabel });
  }

  async function handleSaveLocation() {
    if (!newLocationName.trim()) return;
    savingLocation = true;
    locationError = '';
    try {
      const created = await EventsService.createLocation({
        name: newLocationName.trim(),
        city: newLocationCity.trim() || undefined,
        address: newLocationAddress.trim() || undefined,
        country: newLocationCountry.trim() || undefined,
      });
      locations = [...locations, created].sort((a, b) => a.name.localeCompare(b.name));
      selectedLocationId = created.id;
      selectedLocationLabel = locationLabel(created);
      newLocationName = '';
      newLocationCity = '';
      newLocationAddress = '';
      newLocationCountry = 'Belgium';
      showAddLocation = false;
      onchange?.({ locationId: created.id, locationLabel: selectedLocationLabel });
      onlocationsupdated?.(locations);
    } catch (err) {
      locationError = toUserMessage(err, 'Failed to create location');
    } finally {
      savingLocation = false;
    }
  }
</script>

<div class="location-picker">
  <label class="field-label" for="location-picker-select">
    Location{#if required}<span class="required">*</span>{/if}
  </label>
  <select
    id="location-picker-select"
    class="location-select"
    value={selectedLocationId || ''}
    onchange={handleLocationSelect}
    {required}
  >
    <option value="" disabled>Select a location...</option>
    {#each locations as loc (loc.id)}
      <option value={loc.id}>{locationLabel(loc)}</option>
    {/each}
    <option value="__new__">+ Add new location...</option>
  </select>

  {#if showAddLocation}
    <div class="add-location-panel">
      <p class="add-location-title">New Location</p>
      {#if locationError}
        <Alert type="danger" message={locationError} />
      {/if}
      <div class="form-row">
        <Input label="Name" bind:value={newLocationName} required placeholder="e.g. BMX Track Gent" />
      </div>
      <div class="form-row form-row--cols">
        <Input label="City" bind:value={newLocationCity} placeholder="e.g. Gent" />
        <Input label="Country" bind:value={newLocationCountry} placeholder="e.g. Belgium" />
      </div>
      <div class="form-row">
        <Input label="Address" bind:value={newLocationAddress} placeholder="Street and number (optional)" />
      </div>
      <div class="add-location-actions">
        <Button type="button" variant="ghost" size="sm" onclick={() => { showAddLocation = false; }} disabled={savingLocation}>
          Cancel
        </Button>
        <Button type="button" variant="secondary" size="sm" onclick={handleSaveLocation} disabled={savingLocation || !newLocationName.trim()}>
          {savingLocation ? 'Saving...' : 'Save Location'}
        </Button>
      </div>
    </div>
  {/if}
</div>

<style>
  .location-picker {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
  }

  .field-label {
    display: block;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
    margin-bottom: var(--spacing-xs);
  }

  .required {
    color: var(--color-error);
    margin-left: var(--spacing-xxs);
  }

  .location-select {
    width: 100%;
    padding: var(--spacing-sm) var(--spacing-sm-plus);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm, 4px);
    font-size: var(--font-size-sm);
    background: var(--color-bg-primary);
    color: var(--color-text-primary);
    cursor: pointer;
    box-sizing: border-box;
  }

  .location-select:focus {
    outline: none;
    border-color: var(--color-primary);
  }

  .add-location-panel {
    background: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md, 8px);
    padding: var(--spacing-md);
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
  }

  .add-location-title {
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
    margin: 0 0 var(--spacing-xs);
  }

  .form-row {
    display: flex;
    flex-direction: column;
  }

  .form-row--cols {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--spacing-md);
  }

  .add-location-actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--spacing-xs);
    margin-top: var(--spacing-xs);
  }
</style>
