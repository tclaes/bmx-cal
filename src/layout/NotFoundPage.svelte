<script lang="ts">
  import { t } from '../i18n';
</script>

<svelte:head>
  <title>{$t.notFound.title} - BMX Kalender</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="not-found">
  <h1>{$t.notFound.title}</h1>
  <p>{$t.notFound.description}</p>
</div>

<style>
  .not-found {
    align-items: center;
    color: var(--color-text-secondary);
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-height: 50vh;
    text-align: center;
  }

  .not-found h1 {
    color: var(--color-text-primary);
    font-size: var(--font-size-4xl);
    font-weight: var(--font-weight-bold);
    margin-bottom: var(--spacing-md);
  }

  .not-found p {
    font-size: var(--font-size-lg);
  }
</style>
