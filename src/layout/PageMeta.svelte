<script lang="ts">
  import { t, type MetaPath } from '../i18n';

  const SITE_URL = 'https://bmxkalender.be';

  // Texts are under `meta` in the locales. Pages without an entry there set their own title.
  let { path }: { path: MetaPath } = $props();

  let meta = $derived($t.meta[path]);
</script>

<svelte:head>
  <title>{meta.title}</title>
  <meta name="description" content={meta.description} />
  <link rel="canonical" href="{SITE_URL}{path}" />
</svelte:head>
