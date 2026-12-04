<script context="module" lang="ts">
  let nextId = 0;
</script>

<script lang="ts">
  export let type: 'text' | 'email' | 'password' | 'date' | 'time' | 'url' = 'text';
  export let value = '';
  export let placeholder = '';
  export let label = '';
  export let error = '';
  export let disabled = false;
  export let required = false;
  export let id = '';
  export let readonly = false;

  // Without an id the <label for> points nowhere, so fall back to a generated one.
  const fallbackId = `input-${++nextId}`;
  $: inputId = id || fallbackId;
  $: errorId = `${inputId}-error`;
  $: describedBy = error ? errorId : undefined;
  $: inputProps = {
    id: inputId,
    placeholder,
    disabled,
    required,
    readonly: readonly || undefined,
    class: `input${error ? ' error' : ''}`,
    'aria-invalid': !!error || undefined,
    'aria-describedby': describedBy,
  };
</script>

<div class="input-wrapper">
  {#if label}
    <label for={inputId} class="label">{label}</label>
  {/if}
  {#if type === 'text'}
    <input type="text" {...inputProps} bind:value on:input on:change on:blur />
  {:else if type === 'email'}
    <input type="email" {...inputProps} bind:value on:input on:change on:blur />
  {:else if type === 'password'}
    <input type="password" {...inputProps} bind:value on:input on:change on:blur />
  {:else if type === 'date'}
    <input type="date" {...inputProps} bind:value on:input on:change on:blur />
  {:else if type === 'time'}
    <input type="time" {...inputProps} bind:value on:input on:change on:blur />
  {:else}
    <input type="url" {...inputProps} bind:value on:input on:change on:blur />
  {/if}
  {#if error}
    <span id={errorId} class="error-message">{error}</span>
  {/if}
</div>

<style>
  .input-wrapper {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
  }

  .label {
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-primary);
  }

  .input {
    width: 100%;
    padding: var(--spacing-sm) var(--spacing-md);
    font-size: var(--font-size-base);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
    background-color: var(--color-bg-primary);
    color: var(--color-text-primary);
    transition: border-color var(--transition-base);
  }

  .input:focus {
    outline: none;
    border-color: var(--color-primary);
  }

  .input:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }

  .input:disabled {
    background-color: var(--color-bg-secondary);
    cursor: not-allowed;
  }

  .input.error {
    border-color: var(--color-danger);
  }

  .error-message {
    font-size: var(--font-size-sm);
    color: var(--color-danger);
  }
</style>
