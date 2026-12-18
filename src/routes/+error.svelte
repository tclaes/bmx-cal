<script lang="ts">
  import { untrack } from 'svelte';
  import { page } from '$app/state';
  import NotFoundPage from '@layout/NotFoundPage.svelte';
  import PageLoadError from '@layout/PageLoadError.svelte';
  import { shouldReloadAfterChunkError } from '@shared/utils';

  let notFound = $derived(page.status === 404);
  let reloading = $state(false);

  // Any error other than a missing page is a page whose code did not load, typically an open
  // tab after a deploy when the old chunk names are gone. Reload once for this path; a second
  // failure shows the error instead (AppLayout clears the marker after a good load).
  $effect.pre(() => {
    if (notFound) return;
    const path = page.url.pathname;
    untrack(() => {
      if (!shouldReloadAfterChunkError(path)) {
        console.error('[navigation] Could not load the page.', page.error);
        return;
      }
      reloading = true;
      location.reload();
    });
  });
</script>

{#if notFound}
  <NotFoundPage />
{:else if !reloading}
  <PageLoadError />
{/if}
