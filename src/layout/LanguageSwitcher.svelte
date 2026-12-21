<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { locale, localeOfPath, localizedPath, t, SUPPORTED_LOCALES, isLocale } from '../i18n';
  import type { Locale } from '../i18n';
  import { chooseLanguage, preparePlaceNames } from '@shared/utils';

  // Each language in its own language, so it reads correctly whatever the current locale.
  const ENDONYMS: Record<Locale, string> = { en: 'English', nl: 'Nederlands', fr: 'Français' };

  function handleChange(event: Event) {
    const value = (event.currentTarget as HTMLSelectElement).value;
    if (!isLocale(value)) return;
    chooseLanguage(value);
    // The change has user activation, so city translation models may be downloaded now.
    preparePlaceNames(value);

    // Same page, other address. Replaces the history entry, so Back leaves the page instead of
    // undoing the choice. Also when this is the current address: an earlier choice may still be
    // loading, and only a new navigation replaces it.
    const { pathname, search, hash } = page.url;
    if (!localeOfPath(pathname)) return;
    goto(`${localizedPath(pathname, value)}${search}${hash}`, { replace: true, reset: false });
  }
</script>

<!-- Compact select for the header bar: language codes, with the full name as a tooltip. -->
<span class="select-wrap">
  <select id="language-select" class="language-select" value={$locale} aria-label={$t.nav.language} onchange={handleChange}>
    {#each SUPPORTED_LOCALES as code (code)}
      <option value={code} title={ENDONYMS[code]}>{code.toUpperCase()}</option>
    {/each}
  </select>
</span>

<style>
  .select-wrap {
    display: inline-flex;
    position: relative;
  }

  /* Chevron drawn with borders in the text colour; the native popup is kept. */
  .select-wrap::after {
    block-size: calc(var(--spacing-xs) * 1.5);
    border-block-end: 2px solid currentcolor;
    border-inline-end: 2px solid currentcolor;
    color: var(--color-text-muted);
    content: '';
    inline-size: calc(var(--spacing-xs) * 1.5);
    inset-block-start: 50%;
    inset-inline-end: var(--spacing-sm);
    pointer-events: none;
    position: absolute;
    transform: translateY(-75%) rotate(45deg);
  }

  .language-select {
    appearance: none;
    background-color: var(--color-bg-primary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
    color: var(--color-text-primary);
    cursor: pointer;
    font: inherit;
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
    letter-spacing: 0.04em;
    min-block-size: 2rem;
    padding-block: var(--spacing-xxs);
    padding-inline: var(--spacing-sm) var(--spacing-xl);
    transition: border-color var(--transition-base);
  }

  .language-select:hover {
    border-color: var(--color-text-muted);
  }

  .language-select:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }

  /* Below 1024px it sits in the bar next to the menu button: a full touch target. */
  @media (max-width: 1023px) {
    .language-select {
      min-block-size: var(--touch-target-min);
    }
  }
</style>
