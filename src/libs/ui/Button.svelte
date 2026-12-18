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
    align-items: center;
    border: 1px solid transparent;
    border-radius: var(--border-radius-md);
    cursor: pointer;
    display: inline-flex;
    font-family: var(--font-family-heading);
    font-weight: var(--font-weight-bold);
    gap: var(--spacing-sm);
    justify-content: center;
    letter-spacing: 0.04em;
    min-block-size: var(--touch-target-min);
    text-decoration: none;
    transition: all var(--transition-base);
  }

  .button:disabled,
  .button[aria-disabled='true'] {
    cursor: not-allowed;
    opacity: 0.5;
  }

  .button[aria-disabled='true'] {
    pointer-events: none;
  }

  .button:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }

  .button-sm {
    font-size: var(--font-size-sm);
    padding: var(--spacing-sm) var(--spacing-lg);
  }

  .button-md {
    font-size: var(--font-size-base);
    padding: var(--spacing-sm) var(--spacing-lg);
  }

  .button-lg {
    font-size: var(--font-size-lg);
    padding: var(--spacing-md) var(--spacing-xl);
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
    border-color: var(--color-border);
    color: var(--color-text-primary);
  }

  .button-ghost:hover:not(:disabled) {
    background-color: var(--color-bg-secondary);
  }

  /* Only the outlined ghost toggle: on solid variants the accent text would vanish. */
  .button-ghost[aria-pressed='true'] {
    border-color: var(--color-accent);
    color: var(--color-accent);
  }

  .full-width {
    width: 100%;
  }
</style>
