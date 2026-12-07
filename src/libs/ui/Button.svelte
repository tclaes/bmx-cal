<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
    size?: 'sm' | 'md' | 'lg';
    disabled?: boolean;
    type?: 'button' | 'submit' | 'reset';
    fullWidth?: boolean;
    onclick?: (event: MouseEvent) => void;
    children?: Snippet;
  }

  let {
    variant = 'primary',
    size = 'md',
    disabled = false,
    type = 'button',
    fullWidth = false,
    onclick,
    children
  }: Props = $props();
</script>

<button
  {type}
  {disabled}
  class="button button-{variant} button-{size}"
  class:full-width={fullWidth}
  {onclick}
>
  {@render children?.()}
</button>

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
  }

  .button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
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

  .full-width {
    width: 100%;
  }
</style>
