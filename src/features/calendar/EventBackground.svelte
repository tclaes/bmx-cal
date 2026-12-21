<script lang="ts">
  import { Link } from '@ui';
  import type { EventWithDetails } from '@types';
  import { localHref, t } from '../../i18n';
  import { hasKnownPlace } from './related-races';
  import { raceTypeExplanation, trackAddress } from './race-texts';

  interface Props {
    /** The race whose type and track are explained. */
    event: EventWithDetails;
    mapsUrl: string;
  }

  let { event, mapsUrl }: Props = $props();

  let explanation = $derived(raceTypeExplanation(event.event_type, $t));
  let address = $derived(trackAddress(event));
</script>

{#if explanation}
  <section class="block" aria-labelledby="race-type-heading">
    <h2 id="race-type-heading">{$t.racePage.typeHeading}</h2>
    <p>{explanation}</p>
    <p><Link href={$localHref('/guide')}>{$t.racePage.guideLink}</Link></p>
  </section>
{/if}

{#if hasKnownPlace(event)}
  <section class="block" aria-labelledby="race-track-heading">
    <h2 id="race-track-heading">{$t.racePage.trackHeading}</h2>
    <p class="track">{event.location_details?.name ?? event.location}</p>
    {#if address}<p>{address}</p>{/if}
    <p class="links">
      <Link href={mapsUrl} external>{$t.calendar.viewOnMaps}</Link>
      <Link href={$localHref('/tracks')}>{$t.racePage.tracksLink}</Link>
    </p>
  </section>
{/if}

<style>
  .block {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
  }

  h2 {
    color: var(--color-text-primary);
    font-family: var(--font-family-heading);
    font-size: var(--font-size-2xl);
    margin: 0;
  }

  p {
    color: var(--color-text-secondary);
    line-height: var(--line-height-normal);
    margin: 0;
  }

  .track { color: var(--color-text-primary); }

  .links {
    column-gap: var(--spacing-lg);
    display: flex;
    flex-wrap: wrap;
  }

  p :global(a) {
    align-items: center;
    display: inline-flex;
    min-block-size: var(--touch-target-min);
  }
</style>
