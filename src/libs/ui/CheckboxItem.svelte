<script lang="ts">
  interface Props {
    label: string;
    checked?: boolean;
    value: string;
    onchange?: (value: string) => void;
  }

  let { label, checked = false, value, onchange }: Props = $props();
</script>

<label class="checkbox-item">
  <input
    type="checkbox"
    {checked}
    onchange={() => onchange?.(value)}
  />
  <span class="checkbox-label">{label}</span>
</label>

<style>
  .checkbox-item {
    align-items: center;
    border-radius: var(--border-radius-sm);
    cursor: pointer;
    display: flex;
    gap: var(--spacing-sm);
    padding: var(--spacing-sm) var(--spacing-md);
    transition: background-color var(--transition-base);
  }

  .checkbox-item:hover {
    background-color: var(--color-bg-secondary);
  }

  .checkbox-item input[type="checkbox"] {
    cursor: pointer;
    height: 16px;
    width: 16px;
  }

  .checkbox-label {
    color: var(--color-text-primary);
    font-size: var(--font-size-base);
    user-select: none;
  }
</style>
