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
    align-items: center;
    display: flex;
    gap: var(--spacing-sm);
  }
  .type-name { color: var(--color-text-secondary); }

  .ongoing {
    background-color: var(--color-success-light);
    border-radius: var(--border-radius-full);
    color: var(--color-success);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    padding: var(--spacing-xxs) var(--spacing-sm);
    text-transform: uppercase;
  }

  .title {
    color: var(--color-text-primary);
    font-family: var(--font-family-heading);
    font-size: var(--font-size-4xl);
    font-style: italic;
    line-height: var(--line-height-tight);
    margin: 0;
    overflow-wrap: break-word;
    text-transform: uppercase;
  }

  @media (min-width: 768px) {
    .title { font-size: 48px; }
  }
</style>
