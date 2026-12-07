<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    padding?: 'none' | 'sm' | 'md' | 'lg';
    shadow?: 'sm' | 'md' | 'lg';
    children?: Snippet;
  }

  let { padding = 'md', shadow = 'md', children }: Props = $props();
</script>

<div class="card card-padding-{padding} card-shadow-{shadow}">
  {@render children?.()}
</div>

<style>
  .card {
    background-color: var(--color-bg-primary);
    border-radius: var(--border-radius-lg);
    border: 1px solid var(--color-border);
  }

  .card-padding-none {
    padding: 0;
  }

  .card-padding-sm {
    padding: var(--spacing-md);
  }

  .card-padding-md {
    padding: var(--spacing-lg);
  }

  .card-padding-lg {
    padding: var(--spacing-xl);
  }

  .card-shadow-sm {
    box-shadow: var(--shadow-sm);
  }

  .card-shadow-md {
    box-shadow: var(--shadow-md);
  }

  .card-shadow-lg {
    box-shadow: var(--shadow-lg);
  }
</style>
