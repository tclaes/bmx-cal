<script lang="ts">
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';
  import Button from '@ui/Button.svelte';
  import Link from '@ui/Link.svelte';
  import {
    applyAnalyticsChoice,
    cookieBanner,
    forgetAnalyticsChoice,
    googleAsksConsent,
    loadAnalyticsChoice,
    saveAnalyticsChoice,
    whenPageLoaded,
    type AnalyticsChoice,
  } from '@shared/utils';
  import { t } from '../i18n';

  /** Time Google's consent message gets to appear after the page has loaded, before ours does. */
  const GOOGLE_HEAD_START_MS = 3000;

  let dialog = $state<HTMLDialogElement>();

  onMount(() => {
    const choice = loadAnalyticsChoice();
    if (choice) applyAnalyticsChoice(choice);

    whenPageLoaded(() => setTimeout(ask, GOOGLE_HEAD_START_MS));

    return googleAsksConsent.subscribe((active) => {
      if (!active) return;
      forgetAnalyticsChoice();
      cookieBanner.set('closed');
    });
  });

  function ask() {
    if (get(googleAsksConsent) || $cookieBanner !== 'closed' || loadAnalyticsChoice()) return;
    cookieBanner.set('asked');
  }

  // By itself the banner appears without taking the focus; from the footer, show() moves the
  // focus into it and close() gives it back.
  $effect(() => {
    if (!dialog) return;
    if ($cookieBanner !== 'opened') {
      dialog.open = true;
      return;
    }
    dialog.close();
    dialog.show();
  });

  function choose(choice: AnalyticsChoice) {
    saveAnalyticsChoice(choice);
    dialog?.close();
    cookieBanner.set('closed');
  }
</script>

<!-- Always in the page, so screen readers announce the banner when it appears by itself. -->
<div class="visually-hidden" aria-live="polite">{$cookieBanner === 'asked' ? $t.cookieBanner.title : ''}</div>

{#if $cookieBanner !== 'closed'}
  <!-- Non-modal: the site stays usable without a choice. Both answers look the same on purpose. -->
  <dialog bind:this={dialog} class="cookie-banner" aria-labelledby="cookie-banner-title">
    <div class="text">
      <h2 id="cookie-banner-title">{$t.cookieBanner.title}</h2>
      <p>
        {$t.cookieBanner.text}
        <Link href="/privacy-policy">{$t.cookieBanner.privacy}</Link>
      </p>
    </div>
    <div class="actions">
      <Button variant="secondary" size="sm" onclick={() => choose('denied')}>{$t.cookieBanner.reject}</Button>
      <Button variant="secondary" size="sm" onclick={() => choose('granted')}>{$t.cookieBanner.accept}</Button>
    </div>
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

  .cookie-banner {
    background-color: var(--color-bg-secondary);
    border: none;
    border-block-start: 1px solid var(--color-border);
    box-shadow: var(--shadow-lg);
    box-sizing: border-box;
    color: var(--color-text-primary);
    inline-size: 100%;
    inset: auto 0 0;
    margin: 0;
    max-inline-size: none;
    padding: var(--spacing-sm) var(--spacing-md);
    padding-block-end: calc(var(--spacing-sm) + env(safe-area-inset-bottom));
    position: fixed;
    z-index: var(--z-index-toast);
  }

  .cookie-banner[open] {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-sm) var(--spacing-lg);
    justify-content: center;
  }

  /* Room to scroll the end of the page, and a focused control, clear of the banner. */
  :global(html:has(.cookie-banner[open])) {
    scroll-padding-block-end: calc(3 * var(--spacing-3xl));
  }

  :global(body:has(.cookie-banner[open])) {
    padding-block-end: calc(3 * var(--spacing-3xl));
  }

  .text {
    flex: 1 1 20rem;
    max-inline-size: 45rem;
  }

  h2 {
    font-size: var(--font-size-base);
    margin: 0;
  }

  p {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin: 0;
  }

  .actions {
    display: flex;
    gap: var(--spacing-sm);
  }
</style>
