<script lang="ts">
  import { onMount } from 'svelte';
  import { installPromptStore, updateStore } from '@core/stores';
  import Button from '@ui/Button.svelte';
  import { t } from '../i18n';
  import Logo from '@ui/Logo.svelte';

  let showPrompt = $state(false);
  interface BeforeInstallPromptEvent extends Event {
    prompt(): Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
  }

  let deferredPrompt: BeforeInstallPromptEvent | null = null;
  let dismissed = false;
  let dialog = $state<HTMLDialogElement>();

  // showModal() gives the backdrop, puts the prompt in the top layer, keeps focus inside it
  // and closes it on Escape (a `cancel` event), so no hand-made overlay is needed.
  // A required update comes first: its own modal dialog holds the only way forward, so the
  // install prompt waits (or steps aside) while it is shown, instead of covering it.
  let updateRequired = $derived($updateStore.state === 'mandatory');
  let visible = $derived(showPrompt && !updateRequired);
  $effect(() => {
    if (!dialog) return;
    if (visible && !dialog.open) dialog.showModal();
    if (!visible && dialog.open) dialog.close();
  });

  // Closed by Escape, a button or the backdrop: stop showing it. Stepping aside for a
  // required update is not a dismissal, so the prompt can come back afterwards.
  function handleClose() {
    if (!updateRequired) showPrompt = false;
  }

  // A click on the dialog element itself can only come from its backdrop: the panel fills
  // the dialog, so clicks on the prompt's own content have a target inside the panel.
  function handleBackdropClick(e: MouseEvent) {
    if (e.target === e.currentTarget) handleDismiss();
  }

  onMount(() => {
    const hasSeenPrompt = localStorage.getItem('pwa-install-dismissed');
    if (hasSeenPrompt) {
      dismissed = true;
      return;
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      deferredPrompt = e as BeforeInstallPromptEvent;

      const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

      if (!isStandalone && !isIOS && !dismissed) {
        setTimeout(() => {
          showPrompt = true;
        }, 3000);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    if (isStandalone) {
      installPromptStore.setInstalled(true);
    }

    window.addEventListener('appinstalled', () => {
      showPrompt = false;
      installPromptStore.setInstalled(true);
      deferredPrompt = null;
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  });

  async function handleInstall() {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      showPrompt = false;
      installPromptStore.setInstalled(true);
    }

    deferredPrompt = null;
  }

  function handleDismiss() {
    showPrompt = false;
    dismissed = true;
    localStorage.setItem('pwa-install-dismissed', 'true');
  }
</script>

<dialog
  bind:this={dialog}
  class="install-prompt"
  aria-labelledby="install-title"
  oncancel={handleDismiss}
  onclose={handleClose}
  onclick={handleBackdropClick}
>
  <!-- Always rendered (a closed dialog is hidden), so showModal() can focus its first button. -->
  <div class="install-prompt__panel">
    <button class="close-button" onclick={handleDismiss} aria-label={$t.pwa.close} type="button">
      &times;
    </button>

    <div class="prompt-content">
      <div class="app-icon">
        <Logo wordmark={false} size={80} />
      </div>

      <h3 id="install-title">{$t.pwa.installTitle}</h3>
      <p>{$t.pwa.installDescription}</p>

      <div class="prompt-actions">
        <Button variant="primary" onclick={handleInstall}>
          {$t.pwa.install}
        </Button>
        <Button variant="secondary" onclick={handleDismiss}>
          {$t.pwa.notNow}
        </Button>
      </div>
    </div>
  </div>
</dialog>

<style>
  /* A bottom sheet on small screens, centred from 769px. */
  .install-prompt {
    width: calc(100% - 2 * var(--spacing-md));
    max-width: 500px;
    margin: auto auto 0;
    padding: 0;
    border: none;
    background-color: var(--color-bg-primary);
    color: var(--color-text-primary);
    border-radius: var(--border-radius-lg) var(--border-radius-lg) 0 0;
    box-shadow: 0 -4px 20px color-mix(in srgb, var(--color-shadow) 20%, transparent);
  }

  .install-prompt[open] {
    animation: slide-up 0.3s ease-out;
  }

  .install-prompt::backdrop {
    background-color: var(--color-overlay);
    animation: fade-in 0.2s ease-out;
  }

  .install-prompt__panel {
    position: relative;
  }

  @keyframes fade-in {
    from {
      opacity: 0;
    }

    to {
      opacity: 1;
    }
  }

  @keyframes slide-up {
    from {
      transform: translateY(100%);
    }

    to {
      transform: translateY(0);
    }
  }

  .close-button {
    position: absolute;
    top: var(--spacing-sm);
    right: var(--spacing-sm);
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: none;
    border: none;
    font-size: 28px;
    color: var(--color-text-secondary);
    cursor: pointer;
    border-radius: var(--border-radius-md);
    transition: all var(--transition-base);
  }

  .close-button:hover {
    background-color: var(--color-bg-secondary);
    color: var(--color-text-primary);
  }

  .prompt-content {
    padding: var(--spacing-xl) var(--spacing-lg) var(--spacing-lg);
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: var(--spacing-md);
  }

  .app-icon {
    width: 80px;
    height: 80px;
    border-radius: var(--border-radius-lg);
    overflow: hidden;
    box-shadow: 0 4px 12px color-mix(in srgb, var(--color-shadow) 10%, transparent);
  }


  h3 {
    font-size: var(--font-size-xl);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
    margin: 0;
  }

  p {
    font-size: var(--font-size-base);
    color: var(--color-text-secondary);
    margin: 0;
    line-height: 1.5;
  }

  .prompt-actions {
    display: flex;
    gap: var(--spacing-sm);
    width: 100%;
    margin-top: var(--spacing-sm);
  }

  .prompt-actions :global(button) {
    flex: 1;
  }

  @media (min-width: 769px) {
    .install-prompt {
      margin: auto;
      border-radius: var(--border-radius-lg);
    }
  }

  @media (max-width: 768px) {
    .install-prompt {
      width: 100%;
      max-width: 100%;
    }
  }
</style>
