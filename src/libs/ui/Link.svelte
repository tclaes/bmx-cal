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
    border-radius: var(--border-radius-sm);
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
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
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
    text-decoration: underline;
    text-underline-offset: 3px;
    transition: color var(--transition-fast);
  }

  .footer:hover {
    color: var(--color-text-secondary);
  }

  .primary,
  .secondary {
    align-items: center;
    border-radius: var(--border-radius-md);
    display: inline-flex;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    justify-content: center;
    padding: var(--spacing-sm) var(--spacing-lg);
    text-decoration: none;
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
    border: 1px solid var(--color-border);
    color: var(--color-text-secondary);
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
