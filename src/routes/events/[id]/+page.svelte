<script lang="ts">
  import PageMeta from '@layout/PageMeta.svelte';
  import EventDetailPage from '@features/calendar/EventDetailPage.svelte';
  import type { BuiltRace } from '@features/calendar/related-races';

  let { data }: { data: { built: BuiltRace | null } } = $props();
</script>

<EventDetailPage built={data.built}>
  {#snippet meta({ path, title, description })}
    <PageMeta {path} {title} {description} />
  {/snippet}
</EventDetailPage>
