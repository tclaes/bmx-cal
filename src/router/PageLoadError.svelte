<script lang="ts">
  import { t } from '../i18n';
</script>

<div class="load-error" role="alert">
  <h1>{$t.notFound.loadFailedTitle}</h1>
  <p>{$t.notFound.loadFailedDescription}</p>
  <button type="button" on:click={() => location.reload()}>{$t.pwa.reload}</button>
</div>

<style>
  .load-error {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--spacing-md);
    min-height: 50vh;
    text-align: center;
    color: var(--color-text-secondary);
  }

  .load-error h1 {
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-bold);
    color: var(--color-text-primary);
  }

  .load-error button {
    min-height: var(--touch-target-min);
    padding: 0 var(--spacing-lg);
    border: none;
    border-radius: var(--radius-md);
    background: var(--color-accent);
    color: var(--color-text-on-accent);
    font: inherit;
    font-weight: var(--font-weight-semibold);
    cursor: pointer;
  }

  .load-error button:hover {
    background: var(--color-accent-hover);
  }
</style>
