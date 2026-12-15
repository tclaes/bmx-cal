<script lang="ts">
  import { Input, Select, TypeLabel } from '@ui';
  import type { NewTypeField } from './type-resolution';
  import type { ImportSession } from './import-session.svelte';

  let { session }: { session: ImportSession } = $props();

  let text = $derived(session.currentTypeText);
  let resolution = $derived(session.typeResolutions[text]);
  let typeOptions = $derived(session.availableEventTypes.map((t) => ({ value: t.id, label: t.name })));
  let preview = $derived(
    resolution?.action === 'create'
      ? { name: resolution.name, short_code: resolution.short_code, color_code: resolution.color_code, custom_color: true }
      : null,
  );

  function setField(field: NewTypeField, e: Event) {
    session.setTypeField(text, field, (e.currentTarget as HTMLInputElement).value);
  }
</script>

<div class="type-resolution-inline">
  <div class="resolution-notice">
    <span class="resolution-notice-icon">!</span>
    <span>The file has the event type "{text}", which does not exist. Choose how to handle it.</span>
  </div>

  <div class="resolution-tabs">
    <button
      type="button"
      class="resolution-tab"
      class:active={resolution?.action !== 'create'}
      aria-pressed={resolution?.action !== 'create'}
      onclick={() => session.setTypeAction(text, 'map')}
    >
      Use existing type
    </button>
    {#if session.canCreateTypes}
      <button
        type="button"
        class="resolution-tab"
        class:active={resolution?.action === 'create'}
        aria-pressed={resolution?.action === 'create'}
        onclick={() => session.setTypeAction(text, 'create')}
      >
        Create new type
      </button>
    {/if}
  </div>

  {#if resolution?.action === 'create'}
    <div class="create-fields">
      <Input label="Name" value={resolution.name} oninput={(e) => setField('name', e)} />
      <Input label="Short code (max 4)" value={resolution.short_code} oninput={(e) => setField('short_code', e)} />
    </div>
    <div class="color-row">
      <label class="color-label" for="import-type-color">Color</label>
      <input
        id="import-type-color"
        class="color-input"
        type="color"
        value={resolution.color_code}
        oninput={(e) => setField('color_code', e)}
      />
      {#if preview}<TypeLabel eventType={preview} />{/if}
    </div>
    {#if session.typeProblem}<p class="problem" role="alert">{session.typeProblem}</p>{/if}
    <p class="hint">
      The type is created for {session.teamId ? session.teamName : 'everyone (public)'} when you import.
    </p>
  {:else}
    <Select
      label="Existing event type"
      value={resolution?.action === 'map' ? (resolution.typeId ?? '') : ''}
      options={typeOptions}
      placeholder="Select a type"
      onchange={(e) => session.setTypeMatch(text, e.currentTarget.value)}
    />
  {/if}
</div>

<style>
  .type-resolution-inline {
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

  .create-fields {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--spacing-sm);
  }

  .color-row {
    display: flex;
    align-items: center;
    gap: var(--spacing-md);
  }

  .color-label {
    font-size: var(--font-size-sm);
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

  .problem {
    margin: 0;
    font-size: var(--font-size-sm);
    color: var(--color-danger);
  }

  .hint {
    margin: 0;
    font-size: var(--font-size-xs);
    color: var(--color-text-muted);
  }
</style>
