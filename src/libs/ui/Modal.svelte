<script lang="ts">
  import { tick, type Snippet } from 'svelte';

  interface Props {
    open?: boolean;
    title?: string;
    onclose?: () => void;
    children?: Snippet;
  }

  let { open = false, title = '', onclose, children }: Props = $props();

  let modalContent = $state<HTMLDivElement>();
  let previousActiveElement: HTMLElement | null = null;
  let focusableElements: HTMLElement[] = [];
  let firstFocusable: HTMLElement | null = null;
  let lastFocusable: HTMLElement | null = null;

  function close() {
    onclose?.();
  }

  function handleBackdropClick(event: MouseEvent) {
    if (event.target === event.currentTarget) {
      close();
    }
  }

  function getFocusableElements(): HTMLElement[] {
    if (!modalContent) return [];

    const selector = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return Array.from(modalContent.querySelectorAll(selector));
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      close();
      return;
    }
    trapFocus(event);
  }

  function trapFocus(event: KeyboardEvent) {
    if (event.key !== 'Tab') return;

    if (focusableElements.length === 0) {
      event.preventDefault();
      return;
    }

    if (event.shiftKey) {
      if (document.activeElement === firstFocusable) {
        event.preventDefault();
        lastFocusable?.focus();
      }
    } else {
      if (document.activeElement === lastFocusable) {
        event.preventDefault();
        firstFocusable?.focus();
      }
    }
  }

  async function setupFocusTrap() {
    await tick();

    previousActiveElement = document.activeElement as HTMLElement;

    focusableElements = getFocusableElements();
    firstFocusable = focusableElements[0] || null;
    lastFocusable = focusableElements[focusableElements.length - 1] || null;

    if (firstFocusable) {
      firstFocusable.focus();
    } else if (modalContent) {
      modalContent.focus();
    }
  }

  function restoreFocus() {
    if (previousActiveElement) {
      previousActiveElement.focus();
      previousActiveElement = null;
    }
  }

  $effect(() => {
    if (open) {
      setupFocusTrap();
    } else {
      restoreFocus();
    }
  });
</script>

{#if open}
  <div
    class="modal-backdrop"
    role="presentation"
    onclick={handleBackdropClick}
  >
    <div
      class="modal-content"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      tabindex="-1"
      bind:this={modalContent}
      onkeydown={handleKeydown}
    >
      <div class="modal-header">
        <h2 id="modal-title" class="modal-title">{title}</h2>
        <button class="close-button" onclick={close} aria-label="Close modal" type="button" style="height: 44px; width: 44px;">×</button>
      </div>
      <div class="modal-body">
        {@render children?.()}
      </div>
    </div>
  </div>
{/if}

<style>
  .modal-backdrop {
    align-items: center;
    background-color: var(--color-overlay);
    display: flex;
    height: 100%;
    justify-content: center;
    left: 0;
    padding: var(--spacing-md);
    position: fixed;
    top: 0;
    width: 100%;
    z-index: var(--z-index-modal);
  }

  .modal-content {
    background-color: var(--color-bg-primary);
    border-radius: var(--border-radius-lg);
    box-shadow: var(--shadow-xl);
    max-height: 90vh;
    max-width: 600px;
    overflow-y: auto;
    width: 100%;
  }

  .modal-header {
    align-items: center;
    border-bottom: 1px solid var(--color-border);
    display: flex;
    justify-content: space-between;
    padding: var(--spacing-lg);
  }

  .modal-title {
    color: var(--color-text-primary);
    font-size: var(--font-size-xl);
    font-weight: var(--font-weight-semibold);
  }

  .close-button {
    align-items: center;
    background: none;
    border: none;
    border-radius: var(--border-radius-full);
    color: var(--color-text-secondary);
    cursor: pointer;
    display: flex;
    font-size: var(--font-size-3xl);
    height: 44px;
    justify-content: center;
    line-height: 1;
    min-height: 44px;
    min-width: 44px;
    padding: 0;
    transition: background-color var(--transition-base);
    width: 44px;
  }

  .close-button:hover {
    background-color: var(--color-bg-secondary);
  }

  .close-button:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }

  .modal-body {
    padding: var(--spacing-lg);
  }
</style>
