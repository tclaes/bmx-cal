<script lang="ts">
  import { tick } from 'svelte';
  import Button from '@ui/Button.svelte';
  import { t } from '../../i18n';

  // The production address in every environment: only it keeps working in someone's calendar app.
  const FEED_URL = 'https://bmxkalender.be/calendar.ics';
  const WEBCAL_URL = FEED_URL.replace('https:', 'webcal:');
  const GOOGLE_URL = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(WEBCAL_URL)}`;

  const linkId = $props.id();
  let copyState = $state<'idle' | 'copied' | 'failed'>('idle');

  async function copyLink() {
    // Back to idle first, so a second copy changes the status text again and is announced again.
    copyState = 'idle';
    await tick();
    try {
      await navigator.clipboard.writeText(FEED_URL);
      copyState = 'copied';
    } catch (error) {
      // No clipboard access: show the link, so it can be selected by hand.
      console.warn('[subscribe] Could not copy the calendar link.', error);
      copyState = 'failed';
    }
  }
</script>

<details class="subscribe">
  <summary>
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path d="M2 6h12M5 1.5v3M11 1.5v3M3 3h10a1 1 0 011 1v9a1 1 0 01-1 1H3a1 1 0 01-1-1V4a1 1 0 011-1zM8 8v4M6 10h4" />
    </svg>
    {$t.subscribe.title}
  </summary>

  <div class="panel">
    <p>{$t.subscribe.intro}</p>
    <Button variant="ghost" href={GOOGLE_URL} external fullWidth>{$t.subscribe.google}</Button>
    <!-- external: the router would otherwise take this same-host link as a page of the app. -->
    <Button variant="ghost" href={WEBCAL_URL} external fullWidth>{$t.subscribe.apple}</Button>
    <Button variant="ghost" fullWidth onclick={copyLink}>{$t.subscribe.copy}</Button>

    <p role="status" class="status">
      {#if copyState === 'copied'}{$t.subscribe.copied}{/if}
      {#if copyState === 'failed'}{$t.subscribe.copyFailed}{/if}
    </p>
    {#if copyState === 'failed'}
      <label for={linkId}>{$t.subscribe.linkLabel}</label>
      <input id={linkId} type="text" readonly value={FEED_URL} onfocus={(e) => e.currentTarget.select()} />
    {/if}

    <p>{$t.subscribe.howTo}</p>
    <p>{$t.subscribe.delay}</p>
  </div>
</details>

<style>
  .subscribe {
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-lg);
    background-color: var(--color-bg-secondary);
  }

  summary {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--spacing-sm);
    min-block-size: var(--touch-target-min);
    padding: var(--spacing-sm) var(--spacing-md);
    border-radius: var(--border-radius-lg);
    font-family: var(--font-family-heading);
    font-weight: var(--font-weight-bold);
    letter-spacing: 0.04em;
    color: var(--color-text-primary);
    cursor: pointer;
  }

  summary:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }

  .panel {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
    padding: 0 var(--spacing-md) var(--spacing-md);
  }

  p {
    margin: 0;
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
  }

  /* The status region stays in the page so screen readers announce it; empty, it takes no room. */
  .status:empty {
    position: absolute;
  }

  label {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
  }

  input {
    min-block-size: var(--touch-target-min);
    min-inline-size: 0;
    padding: var(--spacing-sm);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
    background-color: var(--color-bg-primary);
    color: var(--color-text-primary);
    font-size: var(--font-size-base);
  }
</style>
