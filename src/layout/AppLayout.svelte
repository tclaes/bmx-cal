<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { afterNavigate, onNavigate } from '$app/navigation';
  import { page } from '$app/state';
  import { authStore, selectedEventIds } from '@core/stores';
  import { AuthService } from '@core/services';
  import { clearChunkReload, gaMeasurementId, shouldNotIndex, shouldSuppressAds, startThirdPartyScripts, trackPageView } from '@shared/utils';
  import Navigation from './Navigation.svelte';
  import Footer from './Footer.svelte';
  import UpdatePrompt from './UpdatePrompt.svelte';
  import UpdateRequired from './UpdateRequired.svelte';
  import CookieBanner from './CookieBanner.svelte';
  import InstallPrompt from './InstallPrompt.svelte';
  import SkipLink from './SkipLink.svelte';
  import { transitionPage } from './view-transition';
  import { locale } from '../i18n';

  let { children }: { children: Snippet } = $props();

  $effect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = $locale;
    }
  });

  // Every page view, the first one included.
  afterNavigate(({ to }) => {
    if (!to) return;
    trackPageView(to.url.pathname);
    // The page's code loaded, so an earlier reload after a failed chunk for this path no longer
    // counts. Not on the error page: that would undo its marker and could reload forever.
    if (!page.error) clearChunkReload(to.url.pathname);
  });

  onNavigate(transitionPage);

  let suppressAds = $derived(shouldSuppressAds(page.url.pathname));
  let notIndexed = $derived(shouldNotIndex(page.url.pathname));

  onMount(() => {
    // GA and Google's consent message, after the page has loaded.
    startThirdPartyScripts();

    // The page is in the visitor's language now (src/hooks.client.ts): show a prerendered page
    // that src/app.html hid while it was in another language.
    document.documentElement.classList.remove('lang-pending');

    try {
      AuthService.onAuthStateChange((user, event) => {
        authStore.setUser(user);
        if (event === 'SIGNED_OUT') selectedEventIds.set(new Set());
      });
    } catch (e) {
      console.error('Auth state change listener registration failed:', e);
    }

    (async () => {
      try {
        const user = await AuthService.getCurrentUser();
        authStore.setUser(user);
      } catch (e) {
        console.error('Fetching current user failed:', e);
        // Pages behind an access rule wait for this; the listener may still set a user later.
        authStore.setLoading(false);
      }
    })();
  });
</script>

<svelte:head>
  {#if suppressAds}
    <!-- Tell AdSense not to serve ads on utility/auth screens that have no publisher content -->
    <meta name="google" content="noad" />
  {/if}
  {#if notIndexed}
    <meta name="robots" content="noindex" />
  {/if}
</svelte:head>

{#if gaMeasurementId()}
  <CookieBanner />
{/if}
<UpdateRequired />
<UpdatePrompt />
<InstallPrompt />

<div class="app">
  <SkipLink />
  <header class="site-header">
    <Navigation />
  </header>

  <!-- tabindex="-1": the skip link can move focus here without adding a tab stop. -->
  <main id="main-content" class="main-content" tabindex="-1">
    {@render children()}
  </main>

  <Footer />
</div>

<style>
  .app {
    background-color: var(--color-bg-primary);
    display: flex;
    flex-direction: column;
    min-height: 100vh;
  }

  /* The header, not the nav inside it, is sticky: a sticky element only sticks
     within its parent, and .app spans the whole page. */
  header {
    position: sticky;
    top: 0;
    z-index: var(--z-index-header);
  }

  .main-content {
    flex: 1;
    min-height: calc(100vh - 60px);
  }

  /* Focus lands here only from the skip link; the whole page region needs no ring. */
  .main-content:focus {
    outline: none;
  }
</style>
