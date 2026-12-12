<script lang="ts">
  import { authStore, selectedEventIds } from '@core/stores';
  import { AuthService } from '@core/services';
  import { selectionService } from '@core/services';
  import { currentRoute, navigate } from '../router';
  import { t } from '../i18n';
  import { isPlainLeftClick } from '@shared/utils';
  import Logo from '@ui/Logo.svelte';
  import MenuButton from '@ui/MenuButton.svelte';
  import LanguageSwitcher from './LanguageSwitcher.svelte';
  import MobileMenu from './MobileMenu.svelte';
  import NavLink from './NavLink.svelte';
  import { visibleNavItems, isNavItemActive } from './nav-items';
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

  function handleNav(e: MouseEvent, path: string) {
    // Modified clicks (new tab or window) are left to the browser.
    if (!isPlainLeftClick(e)) return;
    e.preventDefault();
    menuOpen = false;
    navigate(path);
  }

  async function handleLogout(e: MouseEvent) {
    e.preventDefault();
    menuOpen = false;
    await AuthService.logout();
    authStore.logout();
    selectionService.clearLocalSelections();
    selectedEventIds.set(new Set());
    navigate('/');
  }

  let user = $derived($authStore.user);
  let items = $derived(visibleNavItems(user));
  let route = $derived($currentRoute);
</script>

<nav class="navigation" aria-label="Main navigation" bind:this={navEl}>
  <div class="nav-container" bind:this={barEl}>
    <a class="nav-brand" href="/" onclick={(e) => handleNav(e, '/')} aria-label={$t.nav.home}>
      <Logo size={48} />
    </a>

    <ul class="nav-links" role="list">
      {#each items as item (item.path)}
        <li>
          <NavLink variant="nav" href={item.path} active={isNavItemActive(item, route)} onclick={(e) => handleNav(e, item.path)}>
            {$t.nav[item.labelKey]}
          </NavLink>
        </li>
      {/each}

      {#if user}
        <li>
          <NavLink variant="nav" tone="signout" href="/" onclick={handleLogout}>
            {$t.nav.signOut}
          </NavLink>
        </li>
      {:else}
        <li>
          <NavLink variant="nav" tone="signin" href="/login" onclick={(e) => handleNav(e, '/login')}>
            {$t.nav.signIn}
          </NavLink>
        </li>
      {/if}

      <li class="nav-language"><LanguageSwitcher variant="nav" /></li>
    </ul>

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
    max-width: var(--layout-max-width);
    margin: 0 auto;
    padding: var(--spacing-md) var(--layout-gutter) 0;
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
  }

  .nav-brand {
    padding: var(--spacing-sm) 0 var(--spacing-sm);
  }

  .nav-links {
    display: flex;
    align-items: flex-end;
    gap: var(--spacing-md);
    list-style: none;
    margin: 0;
    padding: 0 0 var(--spacing-sm);
  }

  .menu-toggle {
    display: none;
  }

  /* .nav-links aligns its items to the bottom; the language select is centred instead. */
  .nav-language {
    align-self: center;
    margin-inline-start: var(--spacing-xs);
  }

  @media (max-width: 1023px) {
    .nav-container {
      align-items: center;
    }

    .nav-links {
      display: none;
    }

    .menu-toggle {
      display: flex;
    }
  }
</style>
