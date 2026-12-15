<script lang="ts">
  import { Input, Select } from '@ui';
  import type { ParsedEvent } from '@types';
  import LocationResolver from './LocationResolver.svelte';
  import TypeResolver from './TypeResolver.svelte';
  import type { ImportSession } from './import-session.svelte';

  let { session, event }: { session: ImportSession; event: ParsedEvent } = $props();

  let eventTypeOptions = $derived([
    { value: '', label: '-- Select type --' },
    ...session.availableEventTypes.map((et) => ({ value: et.id, label: et.name })),
  ]);

  function update(field: keyof ParsedEvent, e: Event) {
    session.updateCurrentEvent(field, (e.currentTarget as HTMLInputElement).value);
  }
</script>

<div class="event-card" class:complete={session.isComplete(session.currentEventIndex)}>
  <div class="event-card-header">
    <div class="event-card-title-row">
      <Input label="Title" value={event.title} oninput={(e) => update('title', e)} />
    </div>
    <div class="event-card-dates">
      <Input label="Date" type="date" value={event.date} oninput={(e) => update('date', e)} />
      <Input label="End Date" type="date" value={event.end_date ?? ''} oninput={(e) => update('end_date', e)} />
    </div>
    <div class="event-card-dates">
      <Input label="Start Time" type="time" value={event.start_time ?? ''} oninput={(e) => update('start_time', e)} />
      <Input label="End Time" type="time" value={event.end_time ?? ''} oninput={(e) => update('end_time', e)} />
    </div>
  </div>

  <div class="event-card-body">
    <div class="field-group">
      <label class="field-label" for="event-type-select">Event type</label>
      <Select
        id="event-type-select"
        value={event.event_type_id ?? ''}
        options={eventTypeOptions}
        onchange={(e) => update('event_type_id', e)}
      />
    </div>

    {#if session.currentTypeIsUnknown}
      <TypeResolver {session} />
    {/if}

    <div class="field-group">
      <label class="field-label" for="event-location-input">Location</label>
      <Input
        id="event-location-input"
        value={event.location ?? ''}
        placeholder="Location name"
        oninput={(e) => update('location', e)}
      />
    </div>

    {#if session.currentLocationIsUnknown}
      <LocationResolver {session} />
    {/if}

    <div class="field-group">
      <label class="field-label" for="event-desc-input">Description</label>
      <textarea
        id="event-desc-input"
        class="event-desc"
        value={event.description ?? ''}
        placeholder="Optional description"
        oninput={(e) => update('description', e)}
        rows="3"
      ></textarea>
    </div>
  </div>
</div>

<style>
  .event-card {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
    padding: var(--spacing-lg);
    background-color: var(--color-bg-primary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
  }

  .event-card.complete {
    border-color: var(--color-success);
  }

  .event-card-header {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
    padding-bottom: var(--spacing-sm);
    border-bottom: 1px solid var(--color-border);
  }

  .event-card-dates {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--spacing-sm);
  }

  .event-card-body {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
  }

  .field-group {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
  }

  .field-label {
    display: block;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
  }

  .event-desc {
    width: 100%;
    padding: var(--spacing-sm) var(--spacing-sm-plus);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm, 4px);
    font-family: inherit;
    font-size: var(--font-size-sm);
    resize: vertical;
    box-sizing: border-box;
    background: var(--color-bg-primary);
    color: var(--color-text-primary);
  }

  .event-desc:focus {
    outline: none;
    border-color: var(--color-primary);
  }

  @media (max-width: 640px) {
    .event-card-dates {
      grid-template-columns: 1fr;
    }
  }
</style>
