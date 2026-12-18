<script lang="ts">
  interface Props {
    color?: string;
    label?: string;
    variant?: 'default' | 'success' | 'warning' | 'error' | undefined;
  }

  let { color = 'var(--badge-default-bg)', label = '', variant = undefined }: Props = $props();

  const variantColors: Record<NonNullable<typeof variant>, string> = {
    default: 'var(--badge-default-bg)',
    success: 'var(--badge-success-bg)',
    warning: 'var(--badge-warning-bg)',
    error: 'var(--badge-error-bg)',
  };

  let effectiveColor = $derived(variant ? variantColors[variant] : color);
</script>

<span class="badge" style="background-color: {effectiveColor}; color: var(--badge-fg);">
  {label}
</span>

<style>
  .badge {
    border-radius: var(--border-radius-full);
    display: inline-block;
    font-family: var(--font-family-heading);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-bold);
    letter-spacing: 0.5px;
    padding: var(--spacing-xs) var(--spacing-sm);
    text-transform: uppercase;
  }
</style>
