<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    href: string;
    /** `nav`: a link in the desktop bar. `menu`: a link in the mobile menu. */
    variant: 'nav' | 'menu';
    /** Highlights the link: its page or a page under it (e.g. Events on an event detail page). */
    active?: boolean;
    /** The link points at exactly the page on screen. */
    current?: boolean;
    /** Sign-in is outlined; sign-out turns red on hover. */
    tone?: 'signin' | 'signout';
    onclick?: (e: MouseEvent) => void;
    children: Snippet;
  }

  let { href, variant, active = false, current = false, tone, onclick, children }: Props = $props();

  // "page" only for the exact page; "true" marks the current section without claiming the page.
  let ariaCurrent: 'page' | true | undefined = $derived.by(() => {
    if (current) return 'page';
    if (active) return true;
    return undefined;
  });
</script>

<a
  class="link"
  class:nav-link={variant === 'nav'}
  class:mobile-link={variant === 'menu'}
  class:signin={tone === 'signin'}
  class:signout={tone === 'signout'}
  class:active
  aria-current={ariaCurrent}
  {href}
  {onclick}
>
  {@render children()}
</a>

<style>
  .link {
    display: block;
    font-weight: var(--font-weight-bold);
    color: var(--color-text-secondary);
    text-decoration: none;
    transition: all var(--transition-base);
  }

  /* .link raises specificity above the variant :hover rules below. */
  .link.signout:hover {
    color: var(--color-danger);
    background-color: var(--color-danger-light);
  }

  /* Desktop bar */
  .nav-link {
    padding: var(--spacing-sm) var(--spacing-md);
    font-family: var(--font-family-heading);
    font-size: var(--font-size-lg);
    letter-spacing: 0.02em;
    white-space: nowrap;
    text-transform: uppercase;
    border-radius: 0;
    border-block-end: 3px solid transparent;
  }

  .nav-link:hover {
    color: var(--color-text-primary);
  }

  .nav-link.active {
    color: var(--color-text-primary);
    border-block-end-color: var(--color-accent);
  }

  .nav-link.signin {
    color: var(--color-text-primary);
    border: 2px solid var(--color-border);
    border-radius: var(--border-radius-md);
  }

  .nav-link.signin:hover {
    border-color: var(--color-primary);
    color: var(--color-primary-hover);
  }

  /* Mobile menu */
  .mobile-link {
    padding: var(--spacing-sm-plus) var(--spacing-sm);
    font-size: var(--font-size-base);
    border-radius: var(--border-radius-md);
  }

  .mobile-link:hover,
  .mobile-link.active {
    color: var(--color-primary);
    background-color: var(--color-primary-light);
  }

  .mobile-link.signin {
    color: var(--color-primary);
    border: 1px solid var(--color-primary);
    margin-top: var(--spacing-sm);
    text-align: center;
  }

  .mobile-link.signin:hover {
    background-color: var(--color-primary);
    color: var(--color-text-on-accent);
  }
</style>
