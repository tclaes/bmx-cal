<script lang="ts">
  import { SITE_URL } from '@shared/utils';
  import { t, type MetaPath } from '../i18n';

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
