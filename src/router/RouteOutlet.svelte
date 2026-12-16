<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { currentRoute } from './index';
  import { findRoute, isAccessGranted, shouldSuppressAds } from './routes';
  import type { Component } from 'svelte';
  import type { PageLoader, RouteDefinition } from './routes';
  import { clearChunkReload, shouldReloadAfterChunkError } from '@shared/utils';
  import { authStore } from '@core/stores';
  import NotFoundPage from './NotFoundPage.svelte';
  import PageLoadError from './PageLoadError.svelte';
  import { swapPage } from './view-transition';

  const SITE_URL = 'https://bmxkalender.be';

  // The page on screen and the route it was loaded for. They change together, once the
  // new page's code has arrived, so the previous page never remounts under the new route.
  // On a new route the previous page stays up meanwhile; on the same route it is cleared
  // only when access ends.
  let shown: { route: string; component: Component<any> } | undefined = $state();
  let failed = $state(false);
  let latest = 0;

  let matched: RouteDefinition | undefined = $derived(findRoute($currentRoute));
  let loader: PageLoader | undefined = $derived(
    matched && isAccessGranted(matched.access, $authStore.user) ? matched.load : matched?.loadFallback
  );
  let suppressAds = $derived(shouldSuppressAds($currentRoute));

  async function loadPage(next: PageLoader | undefined, route: string) {
    const token = ++latest;
    failed = false;
    // Same route, and the new loader is not the route's own page: access ended (signed out, role
    // lost). Take the page down now rather than keep it on screen until the fallback's code
    // arrives. When access is granted instead, the fallback stays up until the page has loaded.
    if (shown?.route === route && next !== matched?.load) shown = undefined;
    if (!next) {
      shown = undefined;
      return;
    }
    try {
      const { default: component } = await next();
      // A newer navigation started while this page was loading: keep that one.
      if (token !== latest) return;
      // Only the route's own page proves its chunk works. The sign-in fallback loads first after a
      // reload (auth is not restored yet), so clearing on it would let a broken protected page loop.
      if (next === matched?.load) clearChunkReload(location.pathname);
      // Animate only a move to another page that was already on screen: not the first render,
      // and not a same-route swap (sign-in fallback to the page, or back).
      const animate = shown !== undefined && shown.route !== route;
      swapPage(() => {
        // A transition's update runs a frame later; a newer navigation may have started by then.
        if (token !== latest) return;
        shown = { route, component };
        return tick();
      }, animate);
    } catch (error) {
      // Only the current navigation may reload or show an error; a stale failure is ignored.
      if (token !== latest) return;
      console.error('[router] Could not load the page.', error);
      if (shouldReloadAfterChunkError(location.pathname)) {
        location.reload();
        return;
      }
      shown = undefined;
      failed = true;
    }
  }

  function updateDocumentMeta(path: string, route: RouteDefinition | undefined) {
    if (!route?.meta) return;
    document.title = route.meta.title;
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', route.meta.description);
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute('href', `${SITE_URL}${path === '/' ? '/' : path}`);
  }

  // Load the page for every new loader or route; only those two re-run it.
  $effect(() => {
    const next = loader;
    const route = $currentRoute;
    untrack(() => loadPage(next, route));
  });

  $effect(() => {
    updateDocumentMeta($currentRoute, matched);
  });
</script>

<svelte:head>
  {#if suppressAds}
    <!-- Tell AdSense not to serve ads on utility/auth screens that have no publisher content -->
    <meta name="google" content="noad" />
  {/if}
</svelte:head>

{#if failed}
  <PageLoadError />
{:else if !loader}
  <NotFoundPage />
{:else if shown}
  {#key shown.route}
    <shown.component />
  {/key}
{/if}
