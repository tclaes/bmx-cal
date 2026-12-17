<script lang="ts">
  import Link from '@ui/Link.svelte';
  import { APP_VERSION, footerLinks } from '@config';
  import { authStore, enabledFeatureFlags, updateStore } from '@core/stores';
  import { visibleLinks, OPEN_COOKIE_SETTINGS_EVENT } from '@shared/utils';
  import { t, interpolate } from '../i18n';

  let links = $derived(visibleLinks(footerLinks, $authStore.user, $enabledFeatureFlags));
  let pageLinks = $derived(links.filter((link) => link.variant !== 'highlight'));
  let highlightLinks = $derived(links.filter((link) => link.variant === 'highlight'));

  function openCookieSettings() {
    window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT));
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
    background-color: var(--color-bg-secondary);
    border-top: 1px solid var(--color-border);
    margin-top: auto;
    padding-block: var(--spacing-md);
  }

  .footer-inner {
    align-items: center;
    color: var(--color-text-muted);
    display: flex;
    flex-wrap: wrap;
    font-size: var(--font-size-sm);
    gap: var(--spacing-md);
    justify-content: center;
    margin: 0 auto;
    max-width: var(--layout-max-width);
    padding-inline: var(--layout-gutter);
  }

  /* Cookie settings is an action, not a page: a button that looks like the footer links. */
  .action {
    color: var(--color-text-muted);
    cursor: pointer;
    font-size: var(--font-size-sm);
    text-decoration: underline;
    text-underline-offset: 3px;
    transition: color var(--transition-fast);
  }

  .action:hover {
    color: var(--color-text-secondary);
  }

  /* Highlighted links (Ko-fi) are Links rendered by the child component, so they are styled through :global. */
  .footer-inner :global(.highlight) {
    border: 1px solid var(--color-primary);
    border-radius: var(--border-radius-full);
    color: var(--color-primary);
    font-weight: var(--font-weight-medium);
    padding: var(--spacing-xxs) var(--spacing-sm);
    transition: all var(--transition-base);
  }

  .footer-inner :global(.highlight:hover) {
    background-color: var(--color-primary);
    color: var(--color-text-on-accent);
  }

  .version {
    background-color: var(--color-bg-primary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
    color: var(--color-text-muted);
    cursor: pointer;
    font-family: monospace;
    font-size: var(--font-size-sm);
    padding: var(--spacing-xxs) var(--spacing-xs);
    transition: all var(--transition-base);
  }

  .version:hover {
    background-color: var(--color-primary-light);
    border-color: var(--color-primary);
  }

  .version:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  .update-message {
    animation: fade-in 0.3s ease;
    background-color: var(--color-primary-light);
    border-radius: var(--border-radius-sm);
    color: var(--color-primary);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    padding: var(--spacing-xxs) var(--spacing-sm);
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
