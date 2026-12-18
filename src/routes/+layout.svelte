<script lang="ts">
  // Self-hosted fonts (only the weights in use; font-display: swap). They replace the
  // render-blocking Google Fonts stylesheet; see docs/coding-styles.md.
  import '@fontsource/barlow/400.css';
  import '@fontsource/barlow/500.css';
  import '@fontsource/barlow/600.css';
  import '@fontsource/barlow-condensed/600.css';
  import '@fontsource/barlow-condensed/700.css';
  import '@fontsource/barlow-condensed/800-italic.css';
  import '../app.css';
  import type { Snippet } from 'svelte';
  import AppLayout from '@layout/AppLayout.svelte';

  let { children }: { children: Snippet } = $props();
</script>

<AppLayout>
  {@render children()}
</AppLayout>
