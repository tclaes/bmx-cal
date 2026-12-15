<script lang="ts">
  import { TypeLabel } from '@ui';
  import type { EventWithDetails } from '@types';
  import { t } from '../../i18n';
  import { localizeEventTitle } from '@shared/utils';

  interface Props {
    event: EventWithDetails;
    ongoing: boolean;
  }

  let { event, ongoing }: Props = $props();
</script>

{#if event.event_type || ongoing}
  <header class="head">
    {#if event.event_type}
      <TypeLabel eventType={event.event_type} />
      <span class="type-name">{event.event_type.name}</span>
    {/if}
    {#if ongoing}<span class="ongoing">{$t.calendar.ongoing}</span>{/if}
  </header>
{/if}

<h1 class="title">{localizeEventTitle(event.title, $t.eventTitles)}</h1>

<style>
  .head {
    display: flex;
    align-items: center;
    gap: var(--spacing-sm);
  }
  .type-name { color: var(--color-text-secondary); }

  .ongoing {
    padding: var(--spacing-xxs) var(--spacing-sm);
    border-radius: var(--border-radius-full);
    background-color: var(--color-success-light);
    color: var(--color-success);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    text-transform: uppercase;
  }

  .title {
    margin: 0;
    font-family: var(--font-family-heading);
    font-size: var(--font-size-4xl);
    font-style: italic;
    text-transform: uppercase;
    line-height: var(--line-height-tight);
    color: var(--color-text-primary);
    overflow-wrap: break-word;
  }

  @media (min-width: 768px) {
    .title { font-size: 48px; }
  }
</style>
