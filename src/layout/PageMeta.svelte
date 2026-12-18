<script lang="ts">
  import { pageMeta, type MetaPath } from '@config';

  const SITE_URL = 'https://bmxkalender.be';

  // Pages without an entry in pageMeta set their own title.
  let { path }: { path: MetaPath } = $props();

  let meta = $derived(pageMeta[path]);
</script>

<svelte:head>
  <title>{meta.title}</title>
  <meta name="description" content={meta.description} />
  <link rel="canonical" href="{SITE_URL}{path}" />
</svelte:head>
