<script lang="ts">
  import { chooseLanguage, isPlainLeftClick } from '@shared/utils';
  import { localeOfPath, localizedPath, SUPPORTED_LOCALES, translationsFor, type Locale } from '../i18n';

  interface Props {
    /** Address of the current page. Nothing renders for a page without an address per language. */
    path: string;
  }

  let { path }: Props = $props();

  // A row for every other language is in the HTML, hidden. src/app.html picks the one to show
  // before the first paint (`data-suggest-lang` on <html>), so nothing moves when the app starts.
  // Each row is in the language it offers.
  let shown = $derived(localeOfPath(path));
  let others = $derived(shown ? SUPPORTED_LOCALES.filter((code) => code !== shown) : []);

  // Both answers are a choice, so the visitor is not asked again (`chooseLanguage` hides the row).
  function follow(event: MouseEvent, code: Locale) {
    // Modified clicks (new tab or window) are left to the browser.
    if (isPlainLeftClick(event)) chooseLanguage(code);
  }

  function dismiss() {
    if (shown) chooseLanguage(shown);
  }
</script>

{#each others as code (code)}
  {@const texts = translationsFor(code)}
  <aside class="suggestion" lang={code} aria-label={texts.nav.language}>
    <a href={localizedPath(path, code)} hreflang={code} onclick={(event) => follow(event, code)}>{texts.nav.readInLanguage}</a>
    <button type="button" aria-label={texts.pwa.dismiss} onclick={dismiss}>&times;</button>
  </aside>
{/each}

<style>
  .suggestion {
    align-items: center;
    background-color: var(--color-bg-secondary);
    border-block-end: 1px solid var(--color-border);
    display: none;
    font-size: var(--font-size-sm);
    gap: var(--spacing-sm);
    justify-content: center;
    padding-inline: var(--layout-gutter);
  }

  :global(html[data-suggest-lang='en']) .suggestion:lang(en),
  :global(html[data-suggest-lang='fr']) .suggestion:lang(fr),
  :global(html[data-suggest-lang='nl']) .suggestion:lang(nl) {
    display: flex;
  }

  a {
    align-items: center;
    color: var(--color-primary);
    display: inline-flex;
    font-weight: var(--font-weight-semibold);
    min-block-size: var(--touch-target-min);
    text-decoration: underline;
  }

  a:focus-visible,
  button:focus-visible {
    border-radius: var(--border-radius-sm);
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }

  button {
    color: var(--color-text-muted);
    cursor: pointer;
    flex-shrink: 0;
    font-size: var(--font-size-lg);
    min-block-size: var(--touch-target-min);
    min-inline-size: var(--touch-target-min);
  }

  button:hover {
    color: var(--color-text-primary);
  }
</style>
