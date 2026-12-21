<script lang="ts">
  import { localHref, t } from '../i18n';
  import { isNavItemActive, isPlainLeftClick } from '@shared/utils';
  import type { NavItem } from '@config';
  import NavLink from './NavLink.svelte';

  interface Props {
    /** Whether the menu is open. Bindable; the menu closes itself on Escape, desktop width and plain link clicks. */
    open?: boolean;
    /** Id the menu toggle's `aria-controls` points at. */
    id: string;
    /** Page links the current user may see, in display order. */
    items: readonly NavItem[];
    /** Current route without its language prefix, to mark the active link. */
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
    {#each items as item (item.id)}
      <li>
        <NavLink variant="menu" href={$localHref(item.href)} active={isNavItemActive(item, route)} onclick={(e) => navigateTo(e, item.href)}>
          {$t.nav[item.labelKey]}
        </NavLink>
      </li>
    {/each}

    {#if signedIn}
      <li>
        <NavLink variant="menu" tone="signout" href={$localHref('/')} onclick={signOut}>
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
  </ul>
{/if}

<style>
  .mobile-menu {
    animation: slide-down 0.15s ease;
    background-color: var(--color-bg-primary);
    border-top: 1px solid var(--color-border);
    display: flex;
    flex-direction: column;
    list-style: none;
    margin: 0;

    /* The menu opens inside the pinned header: keep it within the viewport and let
       it scroll on its own so the last items stay reachable on short screens. */
    max-height: calc(100vh - var(--header-height));
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: var(--spacing-sm) var(--spacing-md) var(--spacing-md);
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

  @media (min-width: 1024px) {
    .mobile-menu {
      display: none !important;
    }
  }
</style>
