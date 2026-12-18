<script lang="ts">
  interface Props {
    type?: 'success' | 'warning' | 'danger' | 'info';
    message?: string;
    dismissible?: boolean;
    onDismiss?: (() => void) | undefined;
  }

  let {
    type = 'info',
    message = '',
    dismissible = false,
    onDismiss = undefined
  }: Props = $props();
</script>

{#if message}
  <div
    class="alert alert-{type}"
    role="alert"
    aria-live={type === 'danger' ? 'assertive' : 'polite'}
  >
    <span class="alert-message">{message}</span>
    {#if dismissible && onDismiss}
      <button class="dismiss-button" onclick={onDismiss} aria-label="Dismiss alert" type="button" style="height: 44px; width: 44px;">×</button>
    {/if}
  </div>
{/if}

<style>
  .alert {
    align-items: center;
    border-radius: var(--border-radius-md);
    display: flex;
    gap: var(--spacing-md);
    justify-content: space-between;
    padding: var(--spacing-md) var(--spacing-lg);
  }

  .alert-success {
    background-color: var(--color-success-light);
    border: 1px solid var(--color-success);
    color: var(--color-success);
  }

  .alert-warning {
    background-color: var(--color-warning-light);
    border: 1px solid var(--color-warning);
    color: var(--color-warning);
  }

  .alert-danger {
    background-color: var(--color-danger-light);
    border: 1px solid var(--color-danger);
    color: var(--color-danger);
  }

  .alert-info {
    background-color: var(--color-primary-light);
    border: 1px solid var(--color-primary);
    color: var(--color-primary);
  }

  .alert-message {
    flex: 1;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
  }

  .dismiss-button {
    align-items: center;
    background: none;
    border: none;
    border-radius: var(--border-radius-full);
    cursor: pointer;
    display: flex;
    font-size: var(--font-size-2xl);
    height: 44px;
    justify-content: center;
    line-height: 1;
    min-height: 44px;
    min-width: 44px;
    opacity: 0.7;
    padding: 0;
    transition: background-color var(--transition-base);
    width: 44px;
  }

  .dismiss-button:hover {
    opacity: 1;
  }

  .dismiss-button:focus-visible {
    opacity: 1;
    outline: 2px solid currentcolor;
    outline-offset: 2px;
  }
</style>
