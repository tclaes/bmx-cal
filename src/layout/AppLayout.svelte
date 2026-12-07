<script lang="ts">
  import { onMount } from 'svelte';
  import { startRouter } from '../router';
  import RouteOutlet from '../router/RouteOutlet.svelte';
  import { authStore, selectedEventIds } from '@core/stores';
  import { AuthService } from '@core/services';
  import Navigation from './Navigation.svelte';
  import Footer from './Footer.svelte';
  import UpdatePrompt from './UpdatePrompt.svelte';
  import UpdateRequired from './UpdateRequired.svelte';
  import WhatsNew from './WhatsNew.svelte';
  import InstallPrompt from './InstallPrompt.svelte';
  import CookieConsent from './CookieConsent.svelte';
  import { locale } from '../i18n';

  $effect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = $locale;
    }
  });

  let loading = import.meta.env.MODE !== 'test';

  onMount(() => {
    try {
      locale.init();
    } catch (e) {
      console.error('Locale initialization failed:', e);
    }

    try {
      startRouter();
    } catch (e) {
      console.error('Router starting failed:', e);
    }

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
      } finally {
        loading = false;
      }
    })();
  });
</script>

<UpdateRequired />
<UpdatePrompt />
<WhatsNew />
<InstallPrompt />
<CookieConsent />

<div class="app">
  <a href="#main-content" class="skip-link">Skip to main content</a>
  <header>
    <Navigation />
  </header>

  <!-- tabindex="-1": the skip link can move focus here without adding a tab stop. -->
  <main id="main-content" class="main-content" tabindex="-1">
    <RouteOutlet />
  </main>

  <Footer />
</div>

<style>
  .app {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    background-color: var(--color-bg-primary);
  }

  /* The header, not the nav inside it, is sticky: a sticky element only sticks
     within its parent, and .app spans the whole page. */
  header {
    position: sticky;
    top: 0;
    z-index: var(--z-index-header);
  }

  .skip-link {
    position: absolute;
    top: -40px;
    left: 0;
    background: var(--color-primary);
    color: var(--color-text-on-accent);
    padding: var(--spacing-sm);
    text-decoration: none;
    z-index: 10000;
    border-radius: 0 0 var(--border-radius-sm) 0;
  }

  .skip-link:focus {
    top: 0;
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
