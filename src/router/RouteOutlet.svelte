<script lang="ts">
  import { currentRoute } from './index';
  import { findRoute, isAccessGranted, shouldSuppressAds } from './routes';
  import type { Component } from 'svelte';
  import type { PageLoader, RouteDefinition } from './routes';
  import { clearChunkReload, shouldReloadAfterChunkError } from './page-loader';
  import { authStore } from '@core/stores';
  import NotFoundPage from './NotFoundPage.svelte';
  import PageLoadError from './PageLoadError.svelte';

  const SITE_URL = 'https://bmxkalender.be';

  let matched: RouteDefinition | undefined;
  let loader: PageLoader | undefined;
  // The page on screen and the route it was loaded for. They change together, once the
  // new page's code has arrived, so the previous page never remounts under the new route.
  let shown: { route: string; component: Component<any> } | undefined;
  let failed = false;
  let latest = 0;

  $: matched = findRoute($currentRoute);
  $: loader =
    matched && isAccessGranted(matched.access, $authStore.user)
      ? matched.load
      : matched?.loadFallback;
  $: loadPage(loader, $currentRoute);
  $: updateDocumentMeta($currentRoute, matched);
  $: suppressAds = shouldSuppressAds($currentRoute);

  async function loadPage(next: PageLoader | undefined, route: string) {
    const token = ++latest;
    failed = false;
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
      shown = { route, component };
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
    <svelte:component this={shown.component} />
  {/key}
{/if}
