<script lang="ts">
  interface Props {
    size?: 'sm' | 'md' | 'lg';
    label?: string;
  }

  let { size = 'md', label = 'Loading...' }: Props = $props();
</script>

<div class="spinner spinner-{size}" role="status" aria-live="polite">
  <span class="sr-only" style="border-width: 0; clip-path: inset(50%); height: 1px; overflow: hidden; padding: 0; position: absolute; white-space: nowrap; width: 1px;">{label}</span>
</div>

<style>
  .spinner {
    animation: spin 0.8s linear infinite;
    border: 3px solid var(--color-border);
    border-radius: var(--border-radius-full);
    border-top-color: var(--color-primary);
    position: relative;
  }

  .spinner-sm {
    height: 20px;
    width: 20px;
  }

  .spinner-md {
    height: 40px;
    width: 40px;
  }

  .spinner-lg {
    height: 60px;
    width: 60px;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  .sr-only {
    border-width: 0;
    clip-path: inset(50%);
    height: 1px;
    /* stylelint-disable-next-line declaration-property-value-disallowed-list -- standard visually-hidden clip pattern */
    margin: -1px;
    overflow: hidden;
    padding: 0;
    position: absolute;
    white-space: nowrap;
    width: 1px;
  }
</style>
