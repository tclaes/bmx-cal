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
        <button type="button" class="btn ghost" onclick={onReject}>
          Reject non-essential
        </button>
        <button type="button" class="btn primary" onclick={onAccept}>
          Accept all
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .cookie-banner {
    animation: slide-up 0.25s ease;
    background-color: var(--color-bg-primary);
    border-block-start: 1px solid var(--color-border);
    box-shadow: 0 -8px 24px color-mix(in srgb, var(--color-shadow) 8%, transparent);
    inset-block-end: 0;
    inset-inline: 0;
    padding-block: var(--spacing-md);
    position: fixed;
    z-index: 9999;
  }

  @keyframes slide-up {
    from {
      opacity: 0;
      transform: translateY(100%);
    }

    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .banner-inner {
    align-items: center;
    display: grid;
    gap: var(--spacing-lg);
    grid-template-columns: 1fr auto;
    margin-inline: auto;
    max-width: var(--layout-max-width);
    padding-inline: var(--layout-gutter);
  }

  .banner-text h2 {
    color: var(--color-text-primary);
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-semibold);
    margin: 0 0 var(--spacing-xs);
  }

  .banner-text p {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    line-height: var(--line-height-relaxed);
    margin: 0;
  }

  .banner-actions {
    display: flex;
    flex-shrink: 0;
    gap: var(--spacing-sm);
  }

  .btn {
    border-radius: var(--border-radius-md);
    cursor: pointer;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    padding-block: var(--spacing-sm);
    padding-inline: var(--spacing-md);
    transition: background-color var(--transition-fast), border-color var(--transition-fast);
    white-space: nowrap;
  }

  .primary {
    background-color: var(--color-primary);
    border: 1px solid var(--color-primary);
    color: var(--color-text-on-accent);
  }

  .primary:hover {
    background-color: var(--color-primary-dark);
  }

  .ghost {
    background-color: transparent;
    border: 1px solid var(--color-border);
    color: var(--color-text-secondary);
  }

  .ghost:hover {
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
