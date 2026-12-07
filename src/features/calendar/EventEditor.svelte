<script lang="ts">
  import { onMount } from 'svelte';
  import type { Event, EventType, Location } from '@types';
  import { Modal, Button, Input, Select } from '@ui';
  import { LocationPicker } from '@shared';
  import { EventsService } from '@core/services';

  interface Props {
    event?: Event | null;
    eventTypes?: EventType[];
    open?: boolean;
    onsaved?: () => void;
    onclose?: () => void;
  }

  let { event = null, eventTypes = [], open = $bindable(false), onsaved, onclose }: Props = $props();

  let locations = $state<Location[]>([]);
  let formData = $state({
    title: '',
    date: '',
    start_time: '',
    end_time: '',
    location: '',
    location_id: '',
    description: '',
    event_type_id: '',
    status: 'upcoming' as 'upcoming' | 'completed' | 'cancelled',
    registration_url: '',
    registration_opens: '',
    registration_deadline: '',
    registration_status: ''
  });

  let saving = $state(false);
  let error = $state('');
  let currentEventId: string | null = null;

  onMount(async () => {
    try {
      locations = await EventsService.getLocations();
    } catch (error) {
      // Without the list the location dropdown only offers "+ Add new location...".
      console.warn('[events] Could not load the location suggestions.', error);
    }
  });

  // Fill the form before the modal renders, once per opened event.
  $effect.pre(() => {
    if (!open) {
      currentEventId = null;
      return;
    }
    if (event && event.id !== currentEventId) {
      formData = {
        title: event.title || '',
        date: event.date || '',
        start_time: event.start_time || '',
        end_time: event.end_time || '',
        location: event.location || '',
        location_id: event.location_id || '',
        description: event.description || '',
        event_type_id: event.event_type_id || '',
        status: event.status || 'upcoming',
        registration_url: event.registration_url || '',
        registration_opens: event.registration_opens || '',
        registration_deadline: event.registration_deadline || '',
        registration_status: event.registration_status || ''
      };
      currentEventId = event.id;
    }
  });

  function handleLocationChange(change: { locationId: string; locationLabel: string }) {
    formData.location_id = change.locationId;
    formData.location = change.locationLabel;
  }

  function handleLocationsUpdated(updated: Location[]) {
    locations = updated;
  }

  async function handleSave() {
    if (!event) return;

    error = '';
    saving = true;

    try {
      const updateData = {
        title: formData.title,
        date: formData.date,
        start_time: formData.start_time || null,
        end_time: formData.end_time || null,
        location: formData.location,
        location_id: formData.location_id || null,
        description: formData.description,
        event_type_id: formData.event_type_id || null,
        status: formData.status,
        registration_url: formData.registration_url || null,
        registration_opens: formData.registration_opens || null,
        registration_deadline: formData.registration_deadline || null,
        registration_status: formData.registration_status || null
      };

      await EventsService.updateEvent(event.id, updateData);
      onsaved?.();
      handleClose();
    } catch (e) {
      error = e instanceof Error ? e.message : 'Failed to save event';
    } finally {
      saving = false;
    }
  }

  function handleClose() {
    open = false;
    error = '';
    onclose?.();
  }
</script>

<Modal {open} onclose={handleClose} title="Edit Event">
  <form onsubmit={(e) => { e.preventDefault(); handleSave(); }}>
    <div class="form-group">
      <Input
        label="Title"
        bind:value={formData.title}
        required
        placeholder="Event title"
      />
    </div>

    <div class="form-group">
      <Input
        label="Date"
        type="date"
        bind:value={formData.date}
        required
      />
    </div>

    <div class="form-group form-group--cols">
      <Input
        label="Start Time"
        type="time"
        bind:value={formData.start_time}
      />
      <Input
        label="End Time"
        type="time"
        bind:value={formData.end_time}
      />
    </div>

    <div class="form-group">
      <LocationPicker
        {locations}
        selectedLocationId={formData.location_id}
        selectedLocationLabel={formData.location}
        onchange={handleLocationChange}
        onlocationsupdated={handleLocationsUpdated}
      />
    </div>

    <div class="form-group">
      <Select
        label="Event Type"
        bind:value={formData.event_type_id}
        options={eventTypes.map(t => ({ value: t.id, label: t.name }))}
        placeholder="Select event type"
      />
    </div>

    <div class="form-group">
      <Select
        label="Status"
        bind:value={formData.status}
        options={[
          { value: 'upcoming', label: 'Upcoming' },
          { value: 'completed', label: 'Completed' },
          { value: 'cancelled', label: 'Cancelled' }
        ]}
      />
    </div>

    <div class="form-group">
      <label class="field-label" for="editor-description">Description</label>
      <textarea
        id="editor-description"
        bind:value={formData.description}
        placeholder="Event description"
        rows="4"
      ></textarea>
    </div>

    {#if !event?.team_id}
    <div class="form-group">
      <Input
        label="Registration URL"
        bind:value={formData.registration_url}
        placeholder="https://registration.jstiming.com/..."
        type="url"
      />
    </div>

    <div class="form-group form-group--cols">
      <Input
        label="Registration Opens"
        type="date"
        bind:value={formData.registration_opens}
      />
      <Input
        label="Registration Deadline"
        type="date"
        bind:value={formData.registration_deadline}
      />
    </div>

    <div class="form-group">
      <Select
        label="Registration Status"
        bind:value={formData.registration_status}
        options={[
          { value: '', label: 'Not Set' },
          { value: 'upcoming', label: 'Upcoming' },
          { value: 'open', label: 'Open' },
          { value: 'closed', label: 'Closed' }
        ]}
      />
    </div>
    {/if}

    {#if error}
      <div class="error-message">{error}</div>
    {/if}

    <div class="form-actions">
      <Button type="button" variant="secondary" onclick={handleClose} disabled={saving}>
        Cancel
      </Button>
      <Button type="submit" disabled={saving}>
        {saving ? 'Saving...' : 'Save Changes'}
      </Button>
    </div>
  </form>
</Modal>

<style>
  .form-group {
    margin-bottom: var(--spacing-md);
  }

  .form-group--cols {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--spacing-md);
  }

  .field-label {
    display: block;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
    margin-bottom: var(--spacing-xs);
  }

  textarea {
    width: 100%;
    padding: var(--spacing-sm) var(--spacing-sm-plus);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
    font-family: inherit;
    font-size: var(--font-size-sm);
    resize: vertical;
    box-sizing: border-box;
    background: var(--color-bg-primary);
    color: var(--color-text-primary);
  }

  textarea:focus {
    outline: none;
    border-color: var(--color-primary);
  }

  .error-message {
    padding: var(--spacing-sm-plus);
    background-color: var(--color-danger-light);
    border: 1px solid var(--color-danger-hover);
    border-radius: var(--border-radius-sm);
    color: var(--color-danger-hover);
    font-size: var(--font-size-sm);
    margin-bottom: var(--spacing-md);
  }

  .form-actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--spacing-sm-plus);
    margin-top: var(--spacing-lg);
  }

  @media (max-width: 480px) {
    .form-group--cols {
      grid-template-columns: 1fr;
    }
  }
</style>
