<script lang="ts">
  import { authStore, enabledFeatureFlags, selectedEventIds } from '@core/stores';
  import { AuthService } from '@core/services';
  import { selectionService } from '@core/services';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { localHref, t, unlocalizedPath } from '../i18n';
  import { isNavItemActive, isPlainLeftClick, visibleLinks } from '@shared/utils';
  import { navItems } from '@config';
  import Logo from '@ui/Logo.svelte';
  import MenuButton from '@ui/MenuButton.svelte';
  import LanguageSwitcher from './LanguageSwitcher.svelte';
  import MobileMenu from './MobileMenu.svelte';
  import NavLink from './NavLink.svelte';
  import { onMount } from 'svelte';

  let menuOpen = $state(false);
  let navEl = $state<HTMLElement>();
  let barEl = $state<HTMLElement>();

  // Publish the bar's height as --header-height so offsets (scroll padding, sticky
  // sidebar, mobile menu cap) clear the pinned header. Only the bar row is measured,
  // so opening the mobile menu does not change it.
  onMount(() => {
    const nav = navEl;
    const bar = barEl;
    if (typeof ResizeObserver === 'undefined' || !nav || !bar) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => {
      const border = parseFloat(getComputedStyle(nav).borderBottomWidth) || 0;
      root.style.setProperty('--header-height', `${bar.offsetHeight + border}px`);
    });
    observer.observe(bar, { box: 'border-box' });
    return () => {
      observer.disconnect();
      root.style.removeProperty('--header-height');
    };
  });

  // SvelteKit follows the link itself; a plain click also closes the mobile menu.
  // Modified clicks (new tab or window) are left to the browser.
  function handleNav(e: MouseEvent) {
    if (isPlainLeftClick(e)) menuOpen = false;
  }

  async function handleLogout(e: MouseEvent) {
    e.preventDefault();
    menuOpen = false;
    await AuthService.logout();
    authStore.logout();
    selectionService.clearLocalSelections();
    selectedEventIds.set(new Set());
    goto($localHref('/'));
  }

  let user = $derived($authStore.user);
  let items = $derived(visibleLinks(navItems, user, $enabledFeatureFlags));
  let route = $derived(unlocalizedPath(page.url.pathname));
</script>

<nav class="navigation" aria-label="Main navigation" bind:this={navEl}>
  <div class="nav-container" bind:this={barEl}>
    <a class="nav-brand" href={$localHref('/')} onclick={handleNav} aria-label={$t.nav.home}>
      <Logo size={48} />
    </a>

    <ul class="nav-links" role="list">
      {#each items as item (item.id)}
        <li>
          <NavLink variant="nav" href={$localHref(item.href)} active={isNavItemActive(item, route)} onclick={handleNav}>
            {$t.nav[item.labelKey]}
          </NavLink>
        </li>
      {/each}

      {#if user}
        <li>
          <NavLink variant="nav" tone="signout" href={$localHref('/')} onclick={handleLogout}>
            {$t.nav.signOut}
          </NavLink>
        </li>
      {:else}
        <li>
          <NavLink variant="nav" tone="signin" href="/login" onclick={handleNav}>
            {$t.nav.signIn}
          </NavLink>
        </li>
      {/if}
    </ul>

    <!-- A site-wide setting, not a page link: its own slot at the right edge, at every width. -->
    <div class="nav-language"><LanguageSwitcher /></div>

    <div class="menu-toggle">
      <MenuButton bind:open={menuOpen} controls="mobile-menu" label={$t.nav.toggleMenu} />
    </div>
  </div>

  <MobileMenu
    bind:open={menuOpen}
    id="mobile-menu"
    {items}
    {route}
    signedIn={!!user}
    onnavigate={handleNav}
    onsignout={handleLogout}
  />
</nav>

<style>
  .navigation {
    background-color: var(--color-bg-primary);
    border-bottom: 1px solid var(--color-border);
    box-shadow: var(--shadow-sm);
  }

  .nav-container {
    align-items: flex-end;
    display: flex;
    justify-content: space-between;
    margin: 0 auto;
    max-width: var(--layout-max-width);
    padding: var(--spacing-md) var(--layout-gutter) 0;
  }

  .nav-brand {
    padding: var(--spacing-sm) 0 var(--spacing-sm);
  }

  .nav-links {
    align-items: flex-end;
    display: flex;
    gap: var(--spacing-md);
    list-style: none;
    margin: 0 0 0 auto;
    padding: 0 0 var(--spacing-sm);
  }

  .menu-toggle {
    display: none;
  }

  /* The links align to the bottom of the bar; the language select is centred instead,
     set apart from them by a thin divider. */
  .nav-language {
    align-self: center;
    border-inline-start: 1px solid var(--color-border);
    flex-shrink: 0;
    margin-inline-start: var(--spacing-lg);
    padding-inline-start: var(--spacing-lg);
  }

  /* A signed-in admin has the most links: tighten the spacing on narrow desktops so
     the switcher stays inside the bar. */
  @media (min-width: 1024px) and (max-width: 1279px) {
    .nav-links {
      gap: 0;
    }

    .nav-language {
      margin-inline-start: var(--spacing-sm);
      padding-inline-start: var(--spacing-sm);
    }
  }

  @media (max-width: 1023px) {
    .nav-container {
      align-items: center;
    }

    .nav-links {
      display: none;
    }

    /* Next to the menu button: no divider, the logo keeps the left edge. */
    .nav-language {
      border-inline-start: none;
      margin-inline: auto var(--spacing-sm);
      padding-inline-start: 0;
    }

    .menu-toggle {
      display: flex;
    }
  }
</style>
