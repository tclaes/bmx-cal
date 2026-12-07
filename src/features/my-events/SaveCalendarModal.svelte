<script lang="ts">
  import Modal from '@ui/Modal.svelte';
  import Button from '@ui/Button.svelte';
  import Input from '@ui/Input.svelte';
  import Alert from '@ui/Alert.svelte';
  import { CalendarService } from '@core/services';
  import type { SavedCalendar } from '@core/services';
  import { formatLongDate } from '@shared/utils';

  interface Props {
    open?: boolean;
    selectedEventIds?: string[];
    onsaved?: (calendar: SavedCalendar) => void;
    onclose?: () => void;
  }

  let { open = false, selectedEventIds = [], onsaved, onclose }: Props = $props();

  let name = $state('');
  let saving = $state(false);
  let error = $state('');

  $effect.pre(() => {
    if (!open) {
      name = '';
      error = '';
      saving = false;
    }
  });

  async function handleSave() {
    error = '';
    if (!name.trim()) {
      error = 'Please enter a name for your calendar';
      return;
    }
    if (selectedEventIds.length === 0) {
      error = 'Please select at least one event before saving';
      return;
    }

    saving = true;
    try {
      const saved = await CalendarService.saveCalendar(name, selectedEventIds);
      onsaved?.(saved);
    } catch (e) {
      error = e instanceof Error ? e.message : 'Failed to save calendar';
    } finally {
      saving = false;
    }
  }

  function handleClose() {
    onclose?.();
  }
</script>

<Modal {open} title="Save calendar" onclose={handleClose}>
  <div class="save-modal-body">
    <p class="description">
      Give your calendar a name to save your current selection of
      <strong>{selectedEventIds.length} event{selectedEventIds.length === 1 ? '' : 's'}</strong>.
    </p>

    {#if error}
      <Alert type="danger" message={error} />
    {/if}

    <form onsubmit={(e) => { e.preventDefault(); handleSave(); }} class="form">
      <Input
        type="text"
        id="calendar-name"
        label="Calendar name"
        placeholder="e.g. My 2026 season"
        bind:value={name}
        required
      />

      <div class="meta">
        <span class="meta-label">Saved on</span>
        <span class="meta-value">
          {formatLongDate(new Date().toISOString())}
        </span>
      </div>

      <div class="actions">
        <Button type="button" variant="secondary" onclick={handleClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? 'Saving...' : 'Save calendar'}
        </Button>
      </div>
    </form>
  </div>
</Modal>

<style>
  .save-modal-body {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-lg);
  }

  .description {
    margin: 0;
    color: var(--color-text-secondary);
    font-size: var(--font-size-base);
    line-height: 1.5;
  }

  .description strong {
    color: var(--color-text-primary);
  }

  .form {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
  }

  .meta {
    display: flex;
    align-items: center;
    gap: var(--spacing-sm);
    padding: var(--spacing-sm) var(--spacing-md);
    background: var(--color-bg-secondary);
    border-radius: var(--border-radius-md);
    font-size: var(--font-size-sm);
  }

  .meta-label {
    color: var(--color-text-secondary);
  }

  .meta-value {
    color: var(--color-text-primary);
    font-weight: var(--font-weight-medium);
  }

  .actions {
    display: flex;
    gap: var(--spacing-sm);
    justify-content: flex-end;
    padding-top: var(--spacing-sm);
  }
</style>
