<script lang="ts">
  import { t } from '../i18n';
</script>

<div class="load-error" role="alert">
  <h1>{$t.notFound.loadFailedTitle}</h1>
  <p>{$t.notFound.loadFailedDescription}</p>
  <button type="button" onclick={() => location.reload()}>{$t.pwa.reload}</button>
</div>

<style>
  .load-error {
    align-items: center;
    color: var(--color-text-secondary);
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
    justify-content: center;
    min-height: 50vh;
    text-align: center;
  }

  .load-error h1 {
    color: var(--color-text-primary);
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-bold);
  }

  .load-error button {
    background: var(--color-accent);
    border: none;
    border-radius: var(--radius-md);
    color: var(--color-text-on-accent);
    cursor: pointer;
    font: inherit;
    font-weight: var(--font-weight-semibold);
    min-height: var(--touch-target-min);
    padding: 0 var(--spacing-lg);
  }

  .load-error button:hover {
    background: var(--color-accent-hover);
  }
</style>
