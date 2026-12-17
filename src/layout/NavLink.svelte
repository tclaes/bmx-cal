<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    href: string;
    /** `nav`: a link in the desktop bar. `menu`: a link in the mobile menu. */
    variant: 'nav' | 'menu';
    active?: boolean;
    /** Sign-in is outlined; sign-out turns red on hover. */
    tone?: 'signin' | 'signout';
    onclick?: (e: MouseEvent) => void;
    children: Snippet;
  }

  let { href, variant, active = false, tone, onclick, children }: Props = $props();
</script>

<a
  class="link"
  class:nav-link={variant === 'nav'}
  class:mobile-link={variant === 'menu'}
  class:signin={tone === 'signin'}
  class:signout={tone === 'signout'}
  class:active
  aria-current={active ? 'page' : undefined}
  {href}
  {onclick}
>
  {@render children()}
</a>

<style>
  .link {
    color: var(--color-text-secondary);
    display: block;
    font-weight: var(--font-weight-bold);
    text-decoration: none;
    transition: all var(--transition-base);
  }

  /* .link raises specificity above the variant :hover rules below. */
  .link.signout:hover {
    background-color: var(--color-danger-light);
    color: var(--color-danger);
  }

  /* Desktop bar */
  .nav-link {
    border-block-end: 3px solid transparent;
    border-radius: 0;
    font-family: var(--font-family-heading);
    font-size: var(--font-size-lg);
    letter-spacing: 0.02em;
    padding: var(--spacing-sm) var(--spacing-md);
    text-transform: uppercase;
    white-space: nowrap;
  }

  .nav-link:hover {
    color: var(--color-text-primary);
  }

  .nav-link.active {
    border-block-end-color: var(--color-accent);
    color: var(--color-text-primary);
  }

  .nav-link.signin {
    border: 2px solid var(--color-border);
    border-radius: var(--border-radius-md);
    color: var(--color-text-primary);
  }

  .nav-link.signin:hover {
    border-color: var(--color-primary);
    color: var(--color-primary-hover);
  }

  /* Mobile menu */
  .mobile-link {
    border-radius: var(--border-radius-md);
    font-size: var(--font-size-base);
    padding: var(--spacing-sm-plus) var(--spacing-sm);
  }

  .mobile-link:hover,
  .mobile-link.active {
    background-color: var(--color-primary-light);
    color: var(--color-primary);
  }

  .mobile-link.signin {
    border: 1px solid var(--color-primary);
    color: var(--color-primary);
    margin-top: var(--spacing-sm);
    text-align: center;
  }

  .mobile-link.signin:hover {
    background-color: var(--color-primary);
    color: var(--color-text-on-accent);
  }
</style>
