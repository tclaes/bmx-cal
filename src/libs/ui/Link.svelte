<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAnchorAttributes } from 'svelte/elements';
  import { followInternalLink, isExternalHref } from './link';

  interface Props extends Omit<HTMLAnchorAttributes, 'href' | 'onclick' | 'class' | 'target' | 'rel'> {
    href: string;
    /**
     * `inline`: a text link in running text. `footer`: muted and underlined.
     * `primary` / `secondary`: a call to action that looks like a filled or outlined button.
     * `plain`: no look of its own, for a link that wraps styled content such as a card.
     */
    variant?: 'inline' | 'footer' | 'primary' | 'secondary' | 'plain';
    /** Opens in a new tab, without opener or referrer. Absolute URLs always do. */
    external?: boolean;
    /** Runs before the link is followed, such as closing a banner. It does not change modified clicks. */
    onclick?: (event: MouseEvent) => void;
    class?: string;
    children: Snippet;
  }

  let { href, variant = 'inline', external = false, onclick, class: className, children, ...rest }: Props = $props();

  let leavesApp = $derived(external || isExternalHref(href));

  function handleClick(e: MouseEvent) {
    onclick?.(e);
    if (leavesApp) return;
    followInternalLink(e, href);
  }
</script>

<a
  {...rest}
  {href}
  target={leavesApp ? '_blank' : undefined}
  rel={leavesApp ? 'noopener noreferrer' : undefined}
  class={['link', variant, className]}
  onclick={handleClick}
>
  {@render children()}
</a>

<style>
  .link {
    cursor: pointer;
  }

  .link:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
    border-radius: var(--border-radius-sm);
  }

  .inline {
    color: var(--color-primary);
    font-weight: var(--font-weight-semibold);
    text-decoration: underline;
  }

  .inline:hover {
    opacity: 0.8;
  }

  .footer {
    font-size: var(--font-size-sm);
    color: var(--color-text-muted);
    text-decoration: underline;
    text-underline-offset: 3px;
    transition: color var(--transition-fast);
  }

  .footer:hover {
    color: var(--color-text-secondary);
  }

  .primary,
  .secondary {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: var(--spacing-sm) var(--spacing-lg);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    text-decoration: none;
    border-radius: var(--border-radius-md);
  }

  .primary {
    background-color: var(--color-primary);
    color: var(--color-text-on-accent);
    transition: background-color var(--transition-fast);
  }

  .primary:hover {
    background-color: var(--color-primary-hover);
  }

  .secondary {
    background-color: transparent;
    color: var(--color-text-secondary);
    border: 1px solid var(--color-border);
    transition: border-color var(--transition-fast), color var(--transition-fast);
  }

  .secondary:hover {
    border-color: var(--color-text-muted);
    color: var(--color-text-primary);
  }

  /* Zero specificity, so the parent's own class for this link always wins. */
  :where(.plain) {
    color: inherit;
    text-decoration: none;
  }
</style>
