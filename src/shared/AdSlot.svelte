<script lang="ts">
  import { onMount } from 'svelte';
  import { ADSENSE_CLIENT, type AdPosition } from '@config';
  import { loadAdSense } from '@shared/utils';
  import { t } from '../i18n';

  interface Props {
    /** Where the slot sits; sets its reserved size (sidebar 300×250, list full width × 280). */
    position: AdPosition;
    /** The AdSense ad unit id. */
    unitId: string;
  }

  let { position, unitId }: Props = $props();

  let ins: HTMLModElement;
  let collapsed = $state(false);

  onMount(() => {
    loadAdSense();

    // No ad for this slot: give the space back, but only while the slot is below the screen,
    // so nothing the visitor is looking at moves. In view it stays an empty framed box.
    const observer = new MutationObserver(() => {
      if (ins.dataset.adStatus !== 'unfilled') return;
      observer.disconnect();
      collapsed = ins.getBoundingClientRect().top >= window.innerHeight;
    });
    observer.observe(ins, { attributes: true, attributeFilter: ['data-ad-status'] });
    return () => observer.disconnect();
  });
</script>

<!-- A fresh <ins> per mount: AdSense fills an element only once. -->
<aside class="ad-slot {position}" aria-label={$t.common.advertisement} hidden={collapsed}>
  <span class="label" aria-hidden="true">{$t.common.advertisement}</span>
  <div class="frame">
    <ins class="adsbygoogle" data-ad-client={ADSENSE_CLIENT} data-ad-slot={unitId} bind:this={ins}></ins>
  </div>
</aside>

<style>
  .ad-slot {
    --ad-height: 280px;
    --ad-width: 100%;

    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
  }

  .ad-slot.sidebar {
    --ad-height: 250px;
    --ad-width: 300px;
  }

  .ad-slot.list { margin-block: var(--spacing-md); }

  .ad-slot[hidden] { display: none; }

  .label {
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  /* Its own dark frame, no hover and no link: an ad must never read as a race row. */
  .frame {
    background-color: var(--color-bg-tertiary);
    border: 1px dashed var(--color-border);
    border-radius: var(--border-radius-md);
    display: flex;
    justify-content: center;
    overflow: hidden;
    padding: var(--spacing-xs);
  }

  /* The reserved size: AdSense fills exactly this box, so a late ad never moves the page. */
  .adsbygoogle {
    block-size: var(--ad-height);
    display: block;
    inline-size: var(--ad-width);
    max-inline-size: 100%;
  }
</style>
