<script lang="ts">
  import { goto } from '$app/navigation';
  import type { EventWithDetails } from '@types';
  import CalendarRaceRow from './CalendarRaceRow.svelte';

  interface Props {
    heading: string;
    races: EventWithDetails[];
  }

  let { heading, races }: Props = $props();

  const headingId = $props.id();
</script>

{#if races.length > 0}
  <section aria-labelledby={headingId}>
    <h2 id={headingId}>{heading}</h2>
    {#each races as event (event.id)}
      <CalendarRaceRow {event} saved={false} onnavigate={goto} />
    {/each}
  </section>
{/if}

<style>
  h2 {
    color: var(--color-text-primary);
    font-family: var(--font-family-heading);
    font-size: var(--font-size-2xl);
    margin: 0 0 var(--spacing-sm);
  }
</style>
