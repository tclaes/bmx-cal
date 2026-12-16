<script lang="ts">
  import type { Snippet } from 'svelte';
  import { followInternalLink } from './link';

  interface Props {
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
    size?: 'sm' | 'md' | 'lg';
    disabled?: boolean;
    type?: 'button' | 'submit' | 'reset';
    fullWidth?: boolean;
    /** Toggle buttons only: whether the toggle is on (sets aria-pressed). */
    pressed?: boolean;
    /** Renders a link with the button look instead of a button. With disabled, the link is inert. */
    href?: string;
    /** With href: opens in a new tab, without opener or referrer. */
    external?: boolean;
    onclick?: (event: MouseEvent) => void;
    children?: Snippet;
  }

  let {
    variant = 'primary',
    size = 'md',
    disabled = false,
    type = 'button',
    fullWidth = false,
    pressed,
    href,
    external = false,
    onclick,
    children
  }: Props = $props();

  // An in-app href is followed client-side, like Link; modified clicks still open a new tab.
  function handleLinkClick(e: MouseEvent) {
    onclick?.(e);
    if (external || !href) return;
    followInternalLink(e, href);
  }
</script>

{#if href && disabled}
  <!-- No href: an inert link that cannot be followed or focused. -->
  <a role="link" aria-disabled="true" class="button button-{variant} button-{size}" class:full-width={fullWidth}>
    {@render children?.()}
  </a>
{:else if href}
  <a
    {href}
    target={external ? '_blank' : undefined}
    rel={external ? 'noopener noreferrer' : undefined}
    class="button button-{variant} button-{size}"
    class:full-width={fullWidth}
    onclick={handleLinkClick}
  >
    {@render children?.()}
  </a>
{:else}
  <button
    {type}
    {disabled}
    aria-pressed={pressed}
    class="button button-{variant} button-{size}"
    class:full-width={fullWidth}
    {onclick}
  >
    {@render children?.()}
  </button>
{/if}

<style>
  .button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--spacing-sm);
    min-block-size: var(--touch-target-min);
    font-family: var(--font-family-heading);
    font-weight: var(--font-weight-bold);
    letter-spacing: 0.04em;
    border-radius: var(--border-radius-md);
    transition: all var(--transition-base);
    cursor: pointer;
    border: 1px solid transparent;
    text-decoration: none;
  }

  .button:disabled,
  .button[aria-disabled='true'] {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .button[aria-disabled='true'] {
    pointer-events: none;
  }

  .button:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }

  .button-sm {
    padding: var(--spacing-sm) var(--spacing-lg);
    font-size: var(--font-size-sm);
  }

  .button-md {
    padding: var(--spacing-sm) var(--spacing-lg);
    font-size: var(--font-size-base);
  }

  .button-lg {
    padding: var(--spacing-md) var(--spacing-xl);
    font-size: var(--font-size-lg);
  }

  .button-primary {
    background-color: var(--color-accent);
    color: var(--color-text-on-accent);
  }

  .button-primary:hover:not(:disabled) {
    background-color: var(--color-accent-hover);
  }

  .button-secondary {
    background-color: var(--color-primary);
    color: var(--color-text-on-accent);
  }

  .button-secondary:hover:not(:disabled) {
    background-color: var(--color-primary-hover);
  }

  .button-danger {
    background-color: var(--color-danger);
    color: var(--color-text-on-accent);
  }

  .button-danger:hover:not(:disabled) {
    background-color: var(--color-danger-hover);
  }

  .button-ghost {
    background-color: transparent;
    color: var(--color-text-primary);
    border-color: var(--color-border);
  }

  .button-ghost:hover:not(:disabled) {
    background-color: var(--color-bg-secondary);
  }

  /* Only the outlined ghost toggle: on solid variants the accent text would vanish. */
  .button-ghost[aria-pressed='true'] {
    color: var(--color-accent);
    border-color: var(--color-accent);
  }

  .full-width {
    width: 100%;
  }
</style>
