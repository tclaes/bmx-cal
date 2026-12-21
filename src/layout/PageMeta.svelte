<script lang="ts">
  import { SITE_URL } from '@shared/utils';
  import { LOCALIZED_PATH, localHref, localizedPath, SUPPORTED_LOCALES, t, type Locale, type MetaPath } from '../i18n';

  // `path` is the page's address without a language prefix. Texts are under `meta` in the locales.
  // A page with content of its own (a news article, a race) passes its own title and description
  // instead; an article also passes the languages it is written in.
  type Props = { path: MetaPath } | { path: string; title: string; description: string; locales?: readonly Locale[] };

  let props: Props = $props();

  let meta = $derived('title' in props ? props : $t.meta[props.path]);

  // The same page in every language, for search engines. Every version lists them all, itself too.
  let alternates = $derived.by(() => {
    if (!LOCALIZED_PATH.test(props.path)) return [];
    const locales = ('locales' in props && props.locales) || SUPPORTED_LOCALES;
    return [
      ...locales.map((locale) => ({ hreflang: locale as string, path: localizedPath(props.path, locale) })),
      { hreflang: 'x-default', path: props.path },
    ];
  });
</script>

<svelte:head>
  <title>{meta.title}</title>
  <meta name="description" content={meta.description} />
  <link rel="canonical" href="{SITE_URL}{$localHref(props.path)}" />
  {#each alternates as { hreflang, path } (hreflang)}
    <link rel="alternate" {hreflang} href="{SITE_URL}{path}" />
  {/each}
</svelte:head>
