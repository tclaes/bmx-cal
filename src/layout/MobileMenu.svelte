<script lang="ts">
  import { t } from '../i18n';
  import { isPlainLeftClick } from '@shared/utils';
  import LanguageSwitcher from './LanguageSwitcher.svelte';
  import NavLink from './NavLink.svelte';
  import { isNavItemActive, type NavItem } from './nav-items';

  interface Props {
    /** Whether the menu is open. Bindable; the menu closes itself on Escape, desktop width and plain link clicks. */
    open?: boolean;
    /** Id the menu toggle's `aria-controls` points at. */
    id: string;
    /** Page links the current user may see, in display order. */
    items: readonly NavItem[];
    /** Current route, to mark the active link. */
    route: string;
    /** Shows Sign out when true, Sign in otherwise. */
    signedIn: boolean;
    onnavigate: (event: MouseEvent, path: string) => void;
    onsignout: (event: MouseEvent) => void;
  }

  let { open = $bindable(false), id, items, route, signedIn, onnavigate, onsignout }: Props = $props();

  /** Matches the 1024px breakpoint where the desktop links replace the menu. */
  const DESKTOP_MIN_WIDTH = 1024;

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && open) open = false;
  }

  function handleResize() {
    if (window.innerWidth >= DESKTOP_MIN_WIDTH && open) open = false;
  }

  function navigateTo(e: MouseEvent, path: string) {
    // Modified clicks (new tab or window) are left to the browser; the menu stays open.
    if (isPlainLeftClick(e)) open = false;
    onnavigate(e, path);
  }

  function signOut(e: MouseEvent) {
    open = false;
    onsignout(e);
  }
</script>

<svelte:window onkeydown={handleKeydown} onresize={handleResize} />

{#if open}
  <ul class="mobile-menu" {id} role="list">
    {#each items as item (item.path)}
      <li>
        <NavLink variant="menu" href={item.path} active={isNavItemActive(item, route)} onclick={(e) => navigateTo(e, item.path)}>
          {$t.nav[item.labelKey]}
        </NavLink>
      </li>
    {/each}

    {#if signedIn}
      <li>
        <NavLink variant="menu" tone="signout" href="/" onclick={signOut}>
          {$t.nav.signOut}
        </NavLink>
      </li>
    {:else}
      <li>
        <NavLink variant="menu" tone="signin" href="/login" onclick={(e) => navigateTo(e, '/login')}>
          {$t.nav.signIn}
        </NavLink>
      </li>
    {/if}

    <li class="mobile-language"><LanguageSwitcher variant="menu" /></li>
  </ul>
{/if}

<style>
  .mobile-menu {
    display: flex;
    flex-direction: column;
    list-style: none;
    margin: 0;
    padding: var(--spacing-sm) var(--spacing-md) var(--spacing-md);
    border-top: 1px solid var(--color-border);
    background-color: var(--color-bg-primary);
    animation: slide-down 0.15s ease;

    /* The menu opens inside the pinned header: keep it within the viewport and let
       it scroll on its own so the last items stay reachable on short screens. */
    max-height: calc(100vh - var(--header-height));
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  /* dvh follows the mobile address bar. Guarded with @supports because a
     declaration containing var() is only rejected at computed-value time, so an
     unsupported unit would drop the vh fallback above instead of keeping it. */
  @supports (height: 100dvh) {
    .mobile-menu {
      max-height: calc(100dvh - var(--header-height));
    }
  }

  @keyframes slide-down {
    from {
      opacity: 0;
      transform: translateY(-6px);
    }

    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .mobile-language {
    padding: var(--spacing-md) var(--spacing-sm) var(--spacing-sm);
    border-top: 1px solid var(--color-border);
    margin-top: var(--spacing-sm);
  }

  @media (min-width: 1024px) {
    .mobile-menu {
      display: none !important;
    }
  }
</style>
