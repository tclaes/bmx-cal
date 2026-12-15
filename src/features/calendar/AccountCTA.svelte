<script lang="ts">
  import { navigate } from '../../router';
  import { isPlainLeftClick } from '@shared/utils';
  import { t } from '../../i18n';

  interface Props {
    /** Shows a close button that calls this. */
    onclose?: () => void;
  }

  let { onclose }: Props = $props();

  function signIn(e: MouseEvent) {
    // Modified clicks (new tab or window) are left to the browser.
    if (!isPlainLeftClick(e)) return;
    e.preventDefault();
    navigate('/login');
  }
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
  <button type="button" class="cta-create" onclick={() => navigate('/register')}>{$t.cta.createAccount}</button>
  <p class="cta-sign-in">
    {$t.cta.haveAccount}
    <a href="/login" onclick={signIn}>{$t.cta.signIn}</a>
  </p>
</aside>

<style>
  .account-cta {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
    padding: var(--spacing-md);
    border: 1px solid var(--color-primary);
    border-radius: var(--border-radius-lg);
    background-color: var(--color-bg-secondary);
  }

  .cta-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacing-sm);
  }

  .cta-title {
    margin: 0;
    font-family: var(--font-family-heading);
    font-size: var(--font-size-xl);
    font-weight: var(--font-weight-bold);
    line-height: var(--line-height-tight);
    color: var(--color-text-primary);
  }

  .cta-close {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    min-inline-size: var(--touch-target-min);
    min-block-size: var(--touch-target-min);
    margin: calc(-1 * var(--spacing-sm)) calc(-1 * var(--spacing-sm)) calc(-1 * var(--spacing-sm)) 0;
    color: var(--color-text-secondary);
    cursor: pointer;
  }

  .cta-close:hover { color: var(--color-text-primary); }

  .cta-description,
  .cta-sign-in {
    margin: 0;
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
  }

  .cta-create {
    min-block-size: var(--touch-target-min);
    padding: var(--spacing-sm) var(--spacing-md);
    border-radius: var(--border-radius-md);
    background-color: var(--color-accent);
    color: var(--color-text-on-accent);
    font-family: var(--font-family-heading);
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-bold);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    cursor: pointer;
  }

  .cta-create:hover { background-color: var(--color-accent-hover); }

  .cta-sign-in {
    text-align: center;
  }

  .cta-sign-in a {
    display: inline-flex;
    align-items: center;
    min-block-size: var(--touch-target-min);
    color: var(--color-primary-hover);
    text-decoration: underline;
  }
</style>
