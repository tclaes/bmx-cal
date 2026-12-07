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
      <button class="dismiss-button" onclick={onDismiss} aria-label="Dismiss alert" type="button" style="width: 44px; height: 44px;">×</button>
    {/if}
  </div>
{/if}

<style>
  .alert {
    padding: var(--spacing-md) var(--spacing-lg);
    border-radius: var(--border-radius-md);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacing-md);
  }

  .alert-success {
    background-color: var(--color-success-light);
    color: var(--color-success);
    border: 1px solid var(--color-success);
  }

  .alert-warning {
    background-color: var(--color-warning-light);
    color: var(--color-warning);
    border: 1px solid var(--color-warning);
  }

  .alert-danger {
    background-color: var(--color-danger-light);
    color: var(--color-danger);
    border: 1px solid var(--color-danger);
  }

  .alert-info {
    background-color: var(--color-primary-light);
    color: var(--color-primary);
    border: 1px solid var(--color-primary);
  }

  .alert-message {
    flex: 1;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
  }

  .dismiss-button {
    width: 44px;
    height: 44px;
    min-width: 44px;
    min-height: 44px;
    border-radius: var(--border-radius-full);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: var(--font-size-2xl);
    transition: background-color var(--transition-base);
    line-height: 1;
    opacity: 0.7;
    background: none;
    border: none;
    cursor: pointer;
    padding: 0;
  }

  .dismiss-button:hover {
    opacity: 1;
  }

  .dismiss-button:focus-visible {
    outline: 2px solid currentcolor;
    outline-offset: 2px;
    opacity: 1;
  }
</style>
