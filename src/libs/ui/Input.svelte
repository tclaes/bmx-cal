<script module lang="ts">
  let nextId = 0;
</script>

<script lang="ts">
  type InputEvent = Event & { currentTarget: EventTarget & HTMLInputElement };

  interface Props {
    type?: 'text' | 'email' | 'password' | 'date' | 'time' | 'url' | 'search';
    value?: string;
    placeholder?: string;
    label?: string;
    /** `caps`: the small uppercase heading label of a filter panel. */
    labelStyle?: 'default' | 'caps';
    error?: string;
    disabled?: boolean;
    required?: boolean;
    id?: string;
    readonly?: boolean;
    oninput?: (event: InputEvent) => void;
    onchange?: (event: InputEvent) => void;
    onblur?: (event: FocusEvent & { currentTarget: EventTarget & HTMLInputElement }) => void;
  }

  let {
    type = 'text',
    value = $bindable(''),
    placeholder = '',
    label = '',
    labelStyle = 'default',
    error = '',
    disabled = false,
    required = false,
    id = '',
    readonly = false,
    oninput,
    onchange,
    onblur
  }: Props = $props();

  // Without an id the <label for> points nowhere, so fall back to a generated one.
  const fallbackId = `input-${++nextId}`;
  let inputId = $derived(id || fallbackId);
  let errorId = $derived(`${inputId}-error`);
  let describedBy = $derived(error ? errorId : undefined);
  let inputProps = $derived({
    id: inputId,
    placeholder,
    disabled,
    required,
    readonly: readonly || undefined,
    class: `input${error ? ' error' : ''}`,
    'aria-invalid': !!error || undefined,
    'aria-describedby': describedBy,
  });
</script>

<div class="input-wrapper">
  {#if label}
    <label for={inputId} class="label" class:caps={labelStyle === 'caps'} class:required>{label}</label>
  {/if}
  {#if type === 'text'}
    <input type="text" {...inputProps} bind:value {oninput} {onchange} {onblur} />
  {:else if type === 'email'}
    <input type="email" {...inputProps} bind:value {oninput} {onchange} {onblur} />
  {:else if type === 'password'}
    <input type="password" {...inputProps} bind:value {oninput} {onchange} {onblur} />
  {:else if type === 'date'}
    <input type="date" {...inputProps} bind:value {oninput} {onchange} {onblur} />
  {:else if type === 'search'}
    <input type="search" {...inputProps} bind:value {oninput} {onchange} {onblur} />
  {:else if type === 'time'}
    <input type="time" {...inputProps} bind:value {oninput} {onchange} {onblur} />
  {:else}
    <input type="url" {...inputProps} bind:value {oninput} {onchange} {onblur} />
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

  /* Generated, so the asterisk is neither part of the label text nor read out; the field is already announced as required. */
  .label.required::after {
    content: ' *';
    content: ' *' / '';
    color: var(--color-danger);
  }

  .label.caps {
    font-family: var(--font-family-heading);
    font-weight: var(--font-weight-bold);
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  .input {
    width: 100%;
    min-block-size: var(--touch-target-min);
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
