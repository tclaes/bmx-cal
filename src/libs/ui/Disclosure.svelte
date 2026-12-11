<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    /** The always visible summary text, already translated. */
    label: string;
    /** Decorative icon before the label. */
    icon?: Snippet;
    /** The content that opens and closes. */
    children?: Snippet;
  }

  let { label, icon, children }: Props = $props();
</script>

<!-- Native <details>: it brings keyboard handling, the open state and find-in-page with it. -->
<details class="disclosure">
  <summary>
    {@render icon?.()}
    {label}
  </summary>
  <div class="content">
    {@render children?.()}
  </div>
</details>

<style>
  .disclosure {
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-lg);
    background-color: var(--color-bg-secondary);
  }

  summary {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--spacing-sm);
    min-block-size: var(--touch-target-min);
    padding: var(--spacing-sm) var(--spacing-md);
    border-radius: var(--border-radius-lg);
    font-family: var(--font-family-heading);
    font-weight: var(--font-weight-bold);
    letter-spacing: 0.04em;
    color: var(--color-text-primary);
    cursor: pointer;
  }

  summary:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }

  .content {
    padding: 0 var(--spacing-md) var(--spacing-md);
  }
</style>
