<script lang="ts">
  import { Link } from '@ui';
  import { t } from '../../i18n';

  interface Props {
    /** Shows a close button that calls this. */
    onclose?: () => void;
  }

  let { onclose }: Props = $props();
</script>

<aside class="account-cta" aria-label={$t.cta.title}>
  <div class="cta-head">
    <h2 class="cta-title">{$t.cta.title}</h2>
    {#if onclose}
      <button type="button" class="cta-close" aria-label={$t.cta.close} onclick={onclose}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    {/if}
  </div>
  <p class="cta-description">{$t.cta.description}</p>
  <Link variant="plain" class="cta-create" href="/register">{$t.cta.createAccount}</Link>
  <p class="cta-sign-in">
    {$t.cta.haveAccount}
    <Link variant="plain" href="/login">{$t.cta.signIn}</Link>
  </p>
</aside>

<style>
  .account-cta {
    background-color: var(--color-bg-secondary);
    border: 1px solid var(--color-primary);
    border-radius: var(--border-radius-lg);
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
    padding: var(--spacing-md);
  }

  .cta-head {
    align-items: center;
    display: flex;
    gap: var(--spacing-sm);
    justify-content: space-between;
  }

  .cta-title {
    color: var(--color-text-primary);
    font-family: var(--font-family-heading);
    font-size: var(--font-size-xl);
    font-weight: var(--font-weight-bold);
    line-height: var(--line-height-tight);
    margin: 0;
  }

  .cta-close {
    align-items: center;
    color: var(--color-text-secondary);
    cursor: pointer;
    display: inline-flex;
    flex-shrink: 0;
    justify-content: center;
    margin: calc(-1 * var(--spacing-sm)) calc(-1 * var(--spacing-sm)) calc(-1 * var(--spacing-sm)) 0;
    min-block-size: var(--touch-target-min);
    min-inline-size: var(--touch-target-min);
  }

  .cta-close:hover { color: var(--color-text-primary); }

  .cta-description,
  .cta-sign-in {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin: 0;
  }

  .account-cta :global(.cta-create) {
    align-items: center;
    background-color: var(--color-accent);
    border-radius: var(--border-radius-md);
    color: var(--color-text-on-accent);
    display: flex;
    font-family: var(--font-family-heading);
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-bold);
    justify-content: center;
    letter-spacing: 0.06em;
    min-block-size: var(--touch-target-min);
    padding: var(--spacing-sm) var(--spacing-md);
    text-transform: uppercase;
  }

  .account-cta :global(.cta-create:hover) { background-color: var(--color-accent-hover); }

  .cta-sign-in {
    text-align: center;
  }

  .cta-sign-in :global(a) {
    align-items: center;
    color: var(--color-primary-hover);
    display: inline-flex;
    min-block-size: var(--touch-target-min);
    text-decoration: underline;
  }
</style>
