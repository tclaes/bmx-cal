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
    display: flex;
    align-items: center;
    gap: var(--spacing-sm);
    padding: var(--spacing-sm) var(--spacing-md);
    border-radius: var(--border-radius-sm);
    transition: background-color var(--transition-base);
    cursor: pointer;
  }

  .checkbox-item:hover {
    background-color: var(--color-bg-secondary);
  }

  .checkbox-item input[type="checkbox"] {
    cursor: pointer;
    width: 16px;
    height: 16px;
  }

  .checkbox-label {
    font-size: var(--font-size-base);
    color: var(--color-text-primary);
    user-select: none;
  }
</style>
