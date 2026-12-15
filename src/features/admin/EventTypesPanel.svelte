<script lang="ts">
  import { onMount } from 'svelte';
  import { EventsService, TeamService, EventTypeNameTakenError } from '@core/services';
  import { Alert, Button, Input, Select, TypeLabel } from '@ui';
  import { defaultTypeColor, MAX_EVENT_TYPE_NAME, toUserMessage } from '@shared/utils';
  import type { EventType, Team } from '@types';

  const PUBLIC_SCOPE = '';

  let types = $state<EventType[]>([]);
  let teams = $state<Team[]>([]);
  let loading = $state(true);
  let error = $state('');
  let success = $state('');

  let editing = $state<EventType | null>(null);
  let showForm = $state(false);
  let saving = $state(false);
  let formError = $state('');
  let name = $state('');
  let shortCode = $state('');
  let color = $state('');
  let scope = $state(PUBLIC_SCOPE);

  let teamName = $derived((id: string | null) => teams.find((t) => t.id === id)?.name ?? 'Public');
  let sorted = $derived(
    [...types].sort((a, b) => teamName(a.team_id).localeCompare(teamName(b.team_id)) || a.name.localeCompare(b.name)),
  );
  let preview = $derived({
    name: name || 'Preview',
    short_code: shortCode,
    color_code: color,
    // Same rule as EventsService.updateEventType: an untouched built-in type keeps its token look.
    custom_color:
      !editing ||
      editing.custom_color ||
      color.toLowerCase() !== editing.color_code.toLowerCase() ||
      shortCode.trim().toUpperCase() !== editing.short_code.toUpperCase(),
  });

  async function load() {
    loading = true;
    error = '';
    try {
      [types, teams] = await Promise.all([EventsService.getEventTypes(), TeamService.getTeams()]);
    } catch (err) {
      error = toUserMessage(err, 'Could not load the event types');
    } finally {
      loading = false;
    }
  }

  onMount(load);

  function openNew() {
    editing = null;
    name = '';
    shortCode = '';
    color = defaultTypeColor();
    scope = PUBLIC_SCOPE;
    formError = '';
    success = '';
    showForm = true;
  }

  function openEdit(type: EventType) {
    editing = type;
    name = type.name;
    shortCode = type.short_code;
    color = /^#[0-9a-f]{6}$/i.test(type.color_code) ? type.color_code : defaultTypeColor();
    scope = type.team_id ?? PUBLIC_SCOPE;
    formError = '';
    success = '';
    showForm = true;
  }

  function validate(): string {
    const trimmed = name.trim();
    if (!trimmed) return 'Enter a name';
    if (trimmed.length > MAX_EVENT_TYPE_NAME) return `The name can have at most ${MAX_EVENT_TYPE_NAME} characters`;
    const code = shortCode.trim();
    if (!code) return 'Enter a short code of 1 to 4 characters';
    if (!color) return 'Pick a color';
    if (code.length > 4) return 'The short code can have at most 4 characters';
    const teamId = editing ? editing.team_id : scope || null;
    const clash = types.some(
      (t) => t.id !== editing?.id && t.team_id === teamId && t.name.trim().toLowerCase() === trimmed.toLowerCase(),
    );
    return clash ? 'A type with this name already exists here' : '';
  }

  async function save() {
    formError = validate();
    if (formError) return;
    saving = true;
    const savedName = name.trim();
    try {
      if (editing) {
        await EventsService.updateEventType(editing, { name, color_code: color, short_code: shortCode });
        success = `Saved ${savedName}`;
      } else {
        await EventsService.createEventType({
          name,
          color_code: color,
          short_code: shortCode,
          team_id: scope || null,
        });
        success = `Added ${savedName}`;
      }
      showForm = false;
      await load();
    } catch (err) {
      formError =
        err instanceof EventTypeNameTakenError
          ? 'A type with this name already exists here'
          : toUserMessage(err, 'Could not save the event type');
    } finally {
      saving = false;
    }
  }
</script>

<div class="panel">
  <p class="hint">
    Types appear in the calendar, filters and imports. A team can have several types. Changing a type changes
    every event that uses it.
  </p>

  {#if success}<Alert type="success" message={success} />{/if}
  {#if error}<Alert type="danger" message={error} />{/if}

  {#if showForm}
    <form
      class="form"
      onsubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <h3 class="form-title">{editing ? 'Edit event type' : 'New event type'}</h3>
      {#if formError}<Alert type="danger" message={formError} />{/if}

      <Input label="Name" bind:value={name} required />
      <Input label="Short code (max 4)" bind:value={shortCode} required />

      <div class="color-row">
        <label class="color-label" for="event-type-color">Color</label>
        <input id="event-type-color" class="color-input" type="color" bind:value={color} />
        <TypeLabel eventType={preview} />
      </div>

      {#if editing}
        <p class="hint">Belongs to: {teamName(editing.team_id)}</p>
      {:else}
        <Select
          label="Belongs to"
          bind:value={scope}
          options={[{ value: PUBLIC_SCOPE, label: 'Public (everyone)' }, ...teams.map((t) => ({ value: t.id, label: t.name }))]}
        />
      {/if}

      <div class="actions">
        <Button type="submit" variant="primary" disabled={saving}>Save</Button>
        <Button variant="secondary" onclick={() => (showForm = false)}>Cancel</Button>
      </div>
    </form>
  {:else}
    <div class="toolbar"><Button variant="primary" disabled={saving} onclick={openNew}>Add event type</Button></div>
  {/if}

  {#if loading}
    <p class="hint">Loading…</p>
  {:else}
    <ul class="list">
      {#each sorted as type (type.id)}
        <li class="item">
          <TypeLabel eventType={type} />
          <span class="info">
            <span class="type-name">{type.name}</span>
            <span class="scope">{teamName(type.team_id)}</span>
          </span>
          <Button variant="secondary" size="sm" disabled={saving} onclick={() => openEdit(type)}>Edit</Button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .panel {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
    padding-block-start: var(--spacing-md);
  }

  .hint {
    margin: 0;
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
  }

  .form {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
    padding: var(--spacing-md);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
    background-color: var(--color-bg-secondary);
  }

  .form-title {
    margin: 0;
    font-size: var(--font-size-lg);
  }

  .color-row {
    display: flex;
    align-items: center;
    gap: var(--spacing-md);
  }

  .color-label {
    font-weight: var(--font-weight-semibold);
  }

  .color-input {
    inline-size: var(--touch-target-min);
    block-size: var(--touch-target-min);
    padding: 0;
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
    background: transparent;
    cursor: pointer;
  }

  .actions {
    display: flex;
    gap: var(--spacing-sm);
  }

  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
  }

  .item {
    display: flex;
    align-items: center;
    gap: var(--spacing-md);
    padding: var(--spacing-sm) var(--spacing-md);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
    background-color: var(--color-bg-secondary);
  }

  .info {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-inline-size: 0;
  }

  .scope {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
  }
</style>
