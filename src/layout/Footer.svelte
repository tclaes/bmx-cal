<script lang="ts">
  import Link from '@ui/Link.svelte';
  import { APP_VERSION, footerLinks } from '@config';
  import { authStore, featureFlagsStore, updateStore } from '@core/stores';
  import { visibleLinks } from '@shared/utils';
  import { t, interpolate } from '../i18n';

  // Flags that failed or are still loading enable nothing, so flagged links stay hidden.
  let enabledFlags = $derived(
    new Set(
      $featureFlagsStore.loaded
        ? Object.values($featureFlagsStore.flags).filter((f) => f.enabled).map((f) => f.key)
        : [],
    ),
  );
  let links = $derived(visibleLinks(footerLinks, $authStore.user, enabledFlags));
  let pageLinks = $derived(links.filter((link) => link.variant !== 'highlight'));
  let highlightLinks = $derived(links.filter((link) => link.variant === 'highlight'));

  function openCookieSettings() {
    window.dispatchEvent(new Event('open-cookie-settings'));
  }

  let updateCheckMessage = $state('');
  let showUpdateMessage = $state(false);

  async function handleCheckForUpdates() {
    showUpdateMessage = false;

    const result = await updateStore.check();
    const messages = {
      error: $t.footer.updateFailed,
      none: $t.footer.latestVersion,
      optional: $t.footer.updateAvailable,
      mandatory: $t.footer.updateAvailable,
    };
    updateCheckMessage = messages[result];

    showUpdateMessage = true;
    setTimeout(() => {
      showUpdateMessage = false;
    }, 5000);
  }
</script>

<footer class="footer">
  <div class="footer-inner">
    <span>{interpolate($t.footer.copyright, { year: new Date().getFullYear() })}</span>
    {#each pageLinks as link (link.id)}
      <Link variant="footer" href={link.href} external={link.external}>{$t.footer[link.labelKey]}</Link>
    {/each}
    <button class="action" onclick={openCookieSettings}>{$t.footer.cookieSettings}</button>
    <button
      class="version"
      onclick={handleCheckForUpdates}
      disabled={$updateStore.checking}
      title={interpolate($t.profile.currentVersion, { version: APP_VERSION })}
    >
      {$updateStore.checking ? $t.common.checking : `v${APP_VERSION}`}
    </button>
    {#if showUpdateMessage}
      <span class="update-message">{updateCheckMessage}</span>
    {/if}
    {#each highlightLinks as link (link.id)}
      <Link variant="plain" class="highlight" href={link.href} external={link.external}>{$t.footer[link.labelKey]}</Link>
    {/each}
  </div>
</footer>

<style>
  .footer {
    border-top: 1px solid var(--color-border);
    background-color: var(--color-bg-secondary);
    padding-block: var(--spacing-md);
    margin-top: auto;
  }

  .footer-inner {
    max-width: var(--layout-max-width);
    margin: 0 auto;
    padding-inline: var(--layout-gutter);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--spacing-md);
    flex-wrap: wrap;
    font-size: var(--font-size-sm);
    color: var(--color-text-muted);
  }

  /* Cookie settings is an action, not a page: a button that looks like the footer links. */
  .action {
    font-size: var(--font-size-sm);
    color: var(--color-text-muted);
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
    transition: color var(--transition-fast);
  }

  .action:hover {
    color: var(--color-text-secondary);
  }

  /* Highlighted links (Ko-fi) are Links rendered by the child component, so they are styled through :global. */
  .footer-inner :global(.highlight) {
    color: var(--color-primary);
    font-weight: var(--font-weight-medium);
    border: 1px solid var(--color-primary);
    border-radius: var(--border-radius-full);
    padding: var(--spacing-xxs) var(--spacing-sm);
    transition: all var(--transition-base);
  }

  .footer-inner :global(.highlight:hover) {
    background-color: var(--color-primary);
    color: var(--color-text-on-accent);
  }

  .version {
    font-size: var(--font-size-sm);
    font-family: monospace;
    color: var(--color-text-muted);
    padding: var(--spacing-xxs) var(--spacing-xs);
    border-radius: var(--border-radius-sm);
    background-color: var(--color-bg-primary);
    border: 1px solid var(--color-border);
    cursor: pointer;
    transition: all var(--transition-base);
  }

  .version:hover {
    border-color: var(--color-primary);
    background-color: var(--color-primary-light);
  }

  .version:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .update-message {
    font-size: var(--font-size-sm);
    color: var(--color-primary);
    font-weight: var(--font-weight-medium);
    padding: var(--spacing-xxs) var(--spacing-sm);
    background-color: var(--color-primary-light);
    border-radius: var(--border-radius-sm);
    animation: fade-in 0.3s ease;
  }

  @keyframes fade-in {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }

    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
</style>
