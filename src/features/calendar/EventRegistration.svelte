<script lang="ts">
  import { StartLight } from '@ui';
  import type { EventWithDetails } from '@types';
  import type { RaceView } from '@shared/utils';
  import { formatLongDate } from '@shared/utils';
  import { t } from '../../i18n';

  interface Props {
    event: EventWithDetails;
    status: NonNullable<RaceView['status']>;
    /** Show the register button (registration open and a registration URL set). */
    canRegister: boolean;
  }

  let { event, status, canRegister }: Props = $props();
</script>

<section class="registration" aria-labelledby="reg-heading">
  <h2 id="reg-heading">{$t.calendar.registrationHeading}</h2>
  <div class="status">
    <StartLight state={status.state} label={status.label} />
    <span>{status.label}</span>
  </div>
  {#if event.registration_opens}
    <p class="line">{$t.calendar.registrationOpens.replace('{date}', formatLongDate(event.registration_opens))}</p>
  {/if}
  {#if event.registration_deadline}
    <p class="line">{$t.calendar.registrationDeadline.replace('{date}', formatLongDate(event.registration_deadline))}</p>
  {/if}
  {#if canRegister}
    <a class="register" href={event.registration_url} target="_blank" rel="noopener noreferrer">{$t.calendar.registerAction}</a>
  {/if}
</section>

<style>
  .registration {
    border-block-start: 1px solid var(--color-border);
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
    padding-block-start: var(--spacing-md);
  }

  .registration h2 {
    color: var(--color-text-primary);
    font-family: var(--font-family-heading);
    font-size: var(--font-size-xl);
    margin: 0;
    text-transform: uppercase;
  }

  .status {
    align-items: center;
    color: var(--color-text-secondary);
    display: flex;
    gap: var(--spacing-sm);
  }

  .line {
    color: var(--color-text-secondary);
    margin: 0;
  }

  /* Same look as the not-found page's link back in EventDetailPage.svelte. */
  .register {
    align-items: center;
    background-color: var(--color-accent);
    border-radius: var(--border-radius-lg);
    color: var(--color-text-on-accent);
    display: flex;
    font-family: var(--font-family-heading);
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-bold);
    justify-content: center;
    letter-spacing: 0.06em;
    min-block-size: calc(var(--touch-target-min) + var(--spacing-sm));
    text-decoration: none;
    text-transform: uppercase;
  }

  .register:hover { background-color: var(--color-accent-hover); }

  @media (min-width: 768px) {
    .register {
      align-self: flex-start;
      padding-inline: var(--spacing-xl);
    }
  }
</style>
