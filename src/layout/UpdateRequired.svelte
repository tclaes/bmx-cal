<script lang="ts">
  import { updateStore } from '@core/stores';
  import { pickLocalized } from '@shared/utils';
  import { t, locale } from '../i18n';

  let dialog = $state<HTMLDialogElement>();
  let updating = $state(false);

  function syncOpen(el: HTMLDialogElement, open: boolean) {
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }

  // Escape must not dismiss a mandatory update.
  function preventCancel(event: Event) {
    event.preventDefault();
  }

  // Some browsers close a modal dialog on a repeated Escape even when cancel is prevented.
  function reopenIfRequired() {
    if (required) dialog?.showModal();
  }

  async function update() {
    updating = true;
    await updateStore.applyUpdate();
  }
  let required = $derived($updateStore.state === 'mandatory');
  // An admin may write the message in one language only; any explanation beats the generic text.
  let message = $derived(pickLocalized($updateStore.message, $locale));
  // showModal() puts the notice in the top layer (above every z-index) and makes the rest
  // of the page inert, so the app cannot be used while an update is required.
  $effect(() => {
    if (dialog) syncOpen(dialog, required);
  });
</script>

<dialog
  bind:this={dialog}
  class="update-required"
  role="alertdialog"
  aria-labelledby="update-required-title"
  aria-describedby="update-required-body"
  oncancel={preventCancel}
  onclose={reopenIfRequired}
>
  <!-- Always rendered (a closed dialog is hidden), so showModal() can focus the button. -->
  <div class="panel">
    <h2 id="update-required-title" class="title">{$t.pwa.updateRequiredTitle}</h2>
    <p id="update-required-body" class="body">{message ?? $t.pwa.updateRequiredBody}</p>
    <button class="action" onclick={update} disabled={updating}>
      {$t.pwa.updateNow}
    </button>
  </div>
</dialog>

<style>
  /* Fills the viewport so nothing of the app shows behind it. */
  .update-required {
    border: none;
    color: var(--color-text-primary);
    height: 100%;
    margin: 0;
    max-height: none;
    max-width: none;
    width: 100%;
  }

  .update-required[open] {
    align-items: center;
    background-color: var(--color-bg-primary);
    display: flex;
    justify-content: center;
    padding: var(--spacing-md);
  }

  .panel {
    background-color: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-lg);
    border-top: 3px solid var(--color-accent);
    box-shadow: var(--shadow-xl);
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
    max-width: 420px;
    padding: var(--spacing-lg);
    text-align: center;
    width: 100%;
  }

  .title {
    color: var(--color-text-primary);
    font-size: var(--font-size-xl);
    font-weight: var(--font-weight-bold);
    margin: 0;
  }

  .body {
    color: var(--color-text-secondary);
    font-size: var(--font-size-base);
    margin: 0;
    overflow-wrap: anywhere;
  }

  .action {
    background-color: var(--color-primary);
    border-radius: var(--border-radius-md);
    color: var(--color-text-on-accent);
    cursor: pointer;
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-semibold);
    min-height: var(--touch-target-min);
    padding: var(--spacing-sm) var(--spacing-md);
  }

  .action:hover:not(:disabled) {
    background-color: var(--color-primary-hover);
  }

  .action:disabled {
    cursor: progress;
  }
</style>
