<script lang="ts">
  import type { EventWithDetails } from '@types';
  import { formatDate, formatLongDate } from '@shared/utils';
  import { t } from '../../i18n';

  interface Props {
    event: EventWithDetails;
    /** Location as shown in the calendar, or '' when the race has none. */
    locationLabel: string;
  }

  let { event, locationLabel }: Props = $props();

  function time(v: string | null): string {
    return v ? v.substring(0, 5) : '';
  }

  let dateText = $derived(
    event.end_date && event.end_date !== event.date
      ? `${formatDate(event.date, { day: 'numeric', month: 'short' })} – ${formatLongDate(event.end_date)}`
      : formatLongDate(event.date),
  );
  let timeText = $derived(
    event.start_time ? `${time(event.start_time)}${event.end_time ? ` – ${time(event.end_time)}` : ''}` : '',
  );
  let mapsUrl = $derived(
    event.location_details?.maps_url ??
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`,
  );
</script>

<dl class="facts">
  <dt>{$t.calendar.dateLabel}</dt>
  <dd>{dateText}</dd>
  {#if timeText}
    <dt>{$t.calendar.timeLabel}</dt>
    <dd>{timeText}</dd>
  {/if}
  {#if locationLabel}
    <dt>{$t.calendar.locationLabel}</dt>
    <dd><a href={mapsUrl} target="_blank" rel="noopener noreferrer" title={$t.calendar.viewOnMaps}>{locationLabel}</a></dd>
  {/if}
</dl>

{#if event.description}
  <p class="description">{event.description}</p>
{/if}

<style>
  .facts {
    margin: 0;
  }

  /* Space between the label-value pairs, none inside a pair. */
  dd + dt {
    margin-block-start: var(--spacing-sm);
  }

  dt {
    font-family: var(--font-family-heading);
    font-size: var(--font-size-sm);
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  dd {
    margin: 0;
    font-size: var(--font-size-lg);
    color: var(--color-text-primary);
  }

  dd a {
    color: var(--color-text-primary);
    text-decoration: underline;
  }

  .description {
    margin: 0;
    color: var(--color-text-secondary);
    line-height: var(--line-height-normal);
    white-space: pre-line;
  }
</style>
