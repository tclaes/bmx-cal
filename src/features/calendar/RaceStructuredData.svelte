<script lang="ts">
  import type { EventWithDetails } from '@types';
  import { raceStructuredData } from './race-structured-data';

  interface Props {
    event: EventWithDetails;
    title: string;
    summary: string;
  }

  let { event, title, summary }: Props = $props();

  let json = $derived(raceStructuredData(event, { title, summary }));
</script>

<svelte:head>
  <!-- raceStructuredData escapes every "<", so the text cannot leave the element. -->
  {@html `<script type="application/ld+json">${json}</` + `script>`}
</svelte:head>
