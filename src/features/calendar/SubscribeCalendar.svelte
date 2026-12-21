<script lang="ts">
  import { tick } from 'svelte';
  import { Button, Details, Input } from '@ui';
  import { t } from '../../i18n';

  // The production address in every environment: only it keeps working in someone's calendar app.
  const FEED_URL = 'https://bmxkalender.be/calendar.ics';
  const WEBCAL_URL = FEED_URL.replace('https:', 'webcal:');
  const GOOGLE_URL = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(WEBCAL_URL)}`;

  interface Props {
    /** Whether the block is open. Bindable, so a link to it can open it. */
    open?: boolean;
  }

  let { open = $bindable(false) }: Props = $props();

  const COPY = { idle: 'idle', copied: 'copied', failed: 'failed' } as const;
  let copyState = $state<(typeof COPY)[keyof typeof COPY]>(COPY.idle);

  async function copyLink() {
    // Back to idle first, so a second copy changes the status text again and is announced again.
    copyState = COPY.idle;
    await tick();
    try {
      await navigator.clipboard.writeText(FEED_URL);
      copyState = COPY.copied;
    } catch (error) {
      // No clipboard access: show the link, so it can be selected by hand.
      console.warn('[subscribe] Could not copy the calendar link.', error);
      copyState = COPY.failed;
    }
  }
</script>

<Details variant="centered" bind:open>
  {#snippet summary()}
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path d="M2 6h12M5 1.5v3M11 1.5v3M3 3h10a1 1 0 011 1v9a1 1 0 01-1 1H3a1 1 0 01-1-1V4a1 1 0 011-1zM8 8v4M6 10h4" />
    </svg>
    {$t.subscribe.title}
  {/snippet}

  <div class="panel">
    <p>{$t.subscribe.intro}</p>
    <Button variant="ghost" href={GOOGLE_URL} external fullWidth>{$t.subscribe.google}</Button>
    <!-- external: SvelteKit would otherwise take a same-host link as a page of the app. -->
    <Button variant="ghost" href={WEBCAL_URL} external fullWidth>{$t.subscribe.apple}</Button>
    <Button variant="ghost" fullWidth onclick={copyLink}>{$t.subscribe.copy}</Button>

    <p role="status" class="status">
      {#if copyState === COPY.copied}{$t.subscribe.copied}{/if}
      {#if copyState === COPY.failed}{$t.subscribe.copyFailed}{/if}
    </p>
    {#if copyState === COPY.failed}
      <Input label={$t.subscribe.linkLabel} value={FEED_URL} readonly />
    {/if}

    <p>{$t.subscribe.howTo}</p>
    <p>{$t.subscribe.delay}</p>
  </div>
</Details>

<style>
  .panel {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
  }

  p {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin: 0;
  }

  /* The status region stays in the page so screen readers announce it; empty, it takes no room. */
  .status:empty {
    position: absolute;
  }
</style>
