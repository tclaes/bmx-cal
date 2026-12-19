<script lang="ts">
  import { t, type MetaPath } from '../i18n';

  const SITE_URL = 'https://bmxkalender.be';

  // Texts are under `meta` in the locales. A page with content of its own (a news article) passes
  // its own title and description instead.
  type Props = { path: MetaPath } | { path: string; title: string; description: string };

  let props: Props = $props();

  let meta = $derived('title' in props ? props : $t.meta[props.path]);
</script>

<svelte:head>
  <title>{meta.title}</title>
  <meta name="description" content={meta.description} />
  <link rel="canonical" href="{SITE_URL}{props.path}" />
</svelte:head>
