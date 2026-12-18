<script lang="ts">
  import { untrack } from 'svelte';
  import { updateStore } from '@core/stores';
  import { t } from '../i18n';

  let updating = $state(false);
  let announcement = $state('');

  // Screen readers do not reliably announce a region that is inserted together with its text,
  // so use ariaNotify() where available and otherwise a live region that is always in the page.
  function announce(show: boolean) {
    if (!show) {
      announcement = '';
      return;
    }
    const text = `${$t.pwa.newVersion} ${$t.pwa.actionsAvailable}`;
    const doc = document as Document & { ariaNotify?: (message: string) => void };
    if (typeof doc.ariaNotify === 'function') {
      doc.ariaNotify(text);
      return;
    }
    announcement = text;
  }

  async function reload() {
    updating = true;
    await updateStore.applyUpdate();
  }
  let visible = $derived($updateStore.state === 'optional');
  // Announce when the prompt shows or hides, not again when only the language changes.
  $effect(() => {
    const show = visible;
    untrack(() => announce(show));
  });
</script>

<div class="visually-hidden" aria-live="polite">{announcement}</div>

{#if visible}
  <!-- Non-modal dialog: the app stays usable. Announced via the live region above. -->
  <dialog open class="update-banner" aria-labelledby="update-banner-text">
    <span id="update-banner-text" class="update-text">{$t.pwa.newVersion}</span>
    <button class="update-btn" onclick={reload} disabled={updating}>
      {$t.pwa.reload}
    </button>
    <button class="dismiss-btn" aria-label={$t.pwa.dismiss} onclick={() => updateStore.dismiss()}>
      &times;
    </button>
  </dialog>
{/if}

<style>
  .visually-hidden {
    block-size: 1px;
    clip-path: inset(50%);
    inline-size: 1px;
    overflow: hidden;
    position: absolute;
    white-space: nowrap;
  }

  .update-banner {
    align-items: center;
    animation: slide-up 0.2s ease;
    background-color: var(--color-bg-primary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-lg);
    inset: auto;
    bottom: var(--spacing-lg);
    box-shadow: var(--shadow-lg);
    color: var(--color-text-primary);
    display: flex;
    gap: var(--spacing-md);
    left: 50%;
    margin: 0;
    padding: var(--spacing-sm) var(--spacing-md);
    position: fixed;
    transform: translateX(-50%);
    white-space: nowrap;
    z-index: var(--z-index-toast);
  }

  @keyframes slide-up {
    from {
      opacity: 0;
      transform: translateX(-50%) translateY(12px);
    }

    to {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }
  }

  .update-text {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
  }

  .update-btn {
    background-color: var(--color-primary);
    border-radius: var(--border-radius-md);
    color: var(--color-text-on-accent);
    cursor: pointer;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    min-height: var(--touch-target-min);
    padding: var(--spacing-xs) var(--spacing-sm);
    transition: opacity var(--transition-base);
  }

  .update-btn:hover {
    opacity: 0.85;
  }

  .dismiss-btn {
    border-radius: var(--border-radius-sm);
    color: var(--color-text-muted);
    cursor: pointer;
    font-size: 1.1rem;
    line-height: 1;
    min-height: var(--touch-target-min);
    min-width: var(--touch-target-min);
    padding: var(--spacing-xxs) var(--spacing-xs);
    transition: color var(--transition-base);
  }

  .dismiss-btn:hover {
    color: var(--color-text-primary);
  }

  @media (max-width: 767px) {
    .update-banner {
      bottom: var(--spacing-md);
      left: var(--spacing-md);
      right: var(--spacing-md);
      transform: none;
      white-space: normal;
      width: auto;
    }

    @keyframes slide-up {
      from {
        opacity: 0;
        transform: translateY(12px);
      }

      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
  }
</style>
