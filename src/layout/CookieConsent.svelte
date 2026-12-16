<script lang="ts">
  import { onMount } from 'svelte';
  import {
    loadConsent,
    hasDecided,
    acceptAll,
    rejectAll,
    applyConsentToGoogle,
  } from './cookie-consent';
  import { startThirdPartyScripts, onConsentChange } from './third-party-scripts';
  import Link from '@ui/Link.svelte';
  import { isPlainLeftClick } from '@shared/utils';

  let visible = $state(false);

  onMount(() => {
    const state = loadConsent();
    applyConsentToGoogle(state);
    startThirdPartyScripts(state);
    visible = !hasDecided(state);

    const handler = () => {
      visible = true;
    };
    window.addEventListener('open-cookie-settings', handler);
    return () => window.removeEventListener('open-cookie-settings', handler);
  });

  function onAccept() {
    onConsentChange(acceptAll());
    visible = false;
  }

  function onReject() {
    rejectAll();
    visible = false;
  }

  // The privacy page opens in place: hide the banner (no choice is saved). A new tab keeps it.
  function closeForPrivacy(e: MouseEvent) {
    if (isPlainLeftClick(e)) visible = false;
  }
</script>

{#if visible}
  <div
    class="cookie-banner"
    role="dialog"
    aria-live="polite"
    aria-labelledby="cookie-title"
    aria-describedby="cookie-desc"
  >
    <div class="banner-inner">
      <div class="banner-text">
        <h2 id="cookie-title">We value your privacy</h2>
        <p id="cookie-desc">
          We use essential cookies to make the site work. With your consent
          we also use analytics and advertising cookies (Google Analytics and
          Google AdSense) to measure traffic and fund the project. You can
          change your mind at any time from the footer. See our
          <Link href="/privacy-policy" onclick={closeForPrivacy}>Privacy Policy</Link>.
        </p>
      </div>
      <div class="banner-actions">
        <button type="button" class="btn btn--ghost" onclick={onReject}>
          Reject non-essential
        </button>
        <button type="button" class="btn btn--primary" onclick={onAccept}>
          Accept all
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .cookie-banner {
    position: fixed;
    inset-block-end: 0;
    inset-inline: 0;
    background-color: var(--color-bg-primary);
    border-block-start: 1px solid var(--color-border);
    box-shadow: 0 -8px 24px color-mix(in srgb, var(--color-shadow) 8%, transparent);
    padding-block: var(--spacing-md);
    z-index: 9999;
    animation: slide-up 0.25s ease;
  }

  @keyframes slide-up {
    from {
      transform: translateY(100%);
      opacity: 0;
    }

    to {
      transform: translateY(0);
      opacity: 1;
    }
  }

  .banner-inner {
    max-width: var(--layout-max-width);
    margin-inline: auto;
    padding-inline: var(--layout-gutter);
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: var(--spacing-lg);
  }

  .banner-text h2 {
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-semibold);
    margin: 0 0 var(--spacing-xs);
    color: var(--color-text-primary);
  }

  .banner-text p {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
    line-height: var(--line-height-relaxed);
    margin: 0;
  }

  .banner-actions {
    display: flex;
    gap: var(--spacing-sm);
    flex-shrink: 0;
  }

  .btn {
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    padding-block: var(--spacing-sm);
    padding-inline: var(--spacing-md);
    border-radius: var(--border-radius-md);
    cursor: pointer;
    transition: background-color var(--transition-fast), border-color var(--transition-fast);
    white-space: nowrap;
  }

  .btn--primary {
    background-color: var(--color-primary);
    color: var(--color-text-on-accent);
    border: 1px solid var(--color-primary);
  }

  .btn--primary:hover {
    background-color: var(--color-primary-dark);
  }

  .btn--ghost {
    background-color: transparent;
    color: var(--color-text-secondary);
    border: 1px solid var(--color-border);
  }

  .btn--ghost:hover {
    border-color: var(--color-text-muted);
    color: var(--color-text-primary);
  }

  @media (max-width: 720px) {
    .banner-inner {
      grid-template-columns: 1fr;
    }

    .banner-actions {
      flex-direction: column-reverse;
    }

    .btn {
      inline-size: 100%;
    }
  }
</style>
