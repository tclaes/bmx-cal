<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    /** Plain summary text, already translated. Use `summary` instead for custom content. */
    label?: string;
    /** Custom summary content; replaces `label`. */
    summary?: Snippet;
    /** The content that opens and closes. */
    children?: Snippet;
    /** Whether it is open. Bindable, so a parent can open it or read its state. */
    open?: boolean;
    /** Details with the same name form an accordion: opening one closes the others. */
    name?: string;
    /** `default`: a row with a plus/minus marker (FAQ style). `centered`: a centred summary without marker. */
    variant?: 'default' | 'centered';
    ontoggle?: (open: boolean) => void;
  }

  let { label = '', summary, children, open = $bindable(false), name, variant = 'default', ontoggle }: Props = $props();
</script>

<!-- Native <details>: it brings keyboard handling, find-in-page and name grouping with it. -->
<details class="details {variant}" bind:open {name} ontoggle={(event) => ontoggle?.(event.currentTarget.open)}>
  <summary>
    {#if summary}
      {@render summary()}
    {:else}
      {label}
    {/if}
  </summary>
  <div class="content">
    {@render children?.()}
  </div>
</details>

<style>
  /* interpolate-size lets the content height animate to and from auto where supported. */

  .details {
    background-color: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
    transition: border-color var(--transition-fast);
    interpolate-size: allow-keywords;
  }

  .details[open] {
    border-color: var(--color-primary-light);
  }

  summary {
    display: flex;
    align-items: center;
    gap: var(--spacing-sm);
    min-block-size: var(--touch-target-min);
    padding: var(--spacing-sm) var(--spacing-lg);
    border-radius: inherit;
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-primary);
    cursor: pointer;
    list-style: none;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  summary:hover {
    color: var(--color-primary);
  }

  summary:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }

  .content {
    padding: 0 var(--spacing-lg) var(--spacing-md);
  }

  /* Default variant: label left, marker right, a divider above the content. */

  .default summary {
    justify-content: space-between;
    padding-block: var(--spacing-md);
  }

  .default summary::after {
    content: '+';
    flex-shrink: 0;
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-bold);
    color: var(--color-text-muted);
  }

  .default[open] summary::after {
    content: '\2212';
    color: var(--color-primary);
  }

  .default .content {
    padding-block: var(--spacing-md) var(--spacing-lg);
    border-block-start: 1px solid var(--color-border);
  }

  @media (max-width: 640px) {
    .default summary,
    .default .content {
      padding-inline: var(--spacing-md);
    }
  }

  /* Centered variant: a button-like summary, as in the sidebar. */

  .centered {
    border-radius: var(--border-radius-lg);
  }

  .centered summary {
    justify-content: center;
    font-family: var(--font-family-heading);
    font-weight: var(--font-weight-bold);
    letter-spacing: 0.04em;
  }

  @media (prefers-reduced-motion: no-preference) {
    .details::details-content {
      block-size: 0;
      overflow: clip;
      transition:
        block-size var(--transition-base),
        content-visibility var(--transition-base) allow-discrete;
    }

    .details[open]::details-content {
      block-size: auto;
    }
  }
</style>
