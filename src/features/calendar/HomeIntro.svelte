<script lang="ts">
  import { Link } from '@ui';
  import { localHref, t } from '../../i18n';

  interface Props {
    /** Address of the subscribe block on this page. */
    subscribeHref: string;
    /** The visitor follows the subscribe link. */
    onsubscribe: () => void;
  }

  let { subscribeHref, onsubscribe }: Props = $props();
</script>

<div class="intro">
  <p>{$t.calendar.intro.lead}</p>
  <!-- Native <details>: on a phone the calendar stays the first thing, and the text is still in the
       page for search engines and find-in-page. The wide layout shows it all (styles below). -->
  <details>
    <summary>{$t.calendar.intro.more}</summary>
    <p>{$t.calendar.intro.body}</p>
    <p class="links">
      <Link href={$localHref('/guide')}>{$t.calendar.intro.guide}</Link>
      <Link href={$localHref('/tracks')}>{$t.calendar.intro.tracks}</Link>
      <Link href={subscribeHref} onclick={onsubscribe}>{$t.calendar.intro.subscribe}</Link>
    </p>
  </details>
</div>

<style>
  .intro {
    margin-block-end: var(--spacing-md);
  }

  p {
    color: var(--color-text-secondary);
    line-height: var(--line-height-normal);
    margin: 0;
  }

  summary {
    align-items: center;
    color: var(--color-primary);
    cursor: pointer;
    display: inline-flex;
    font-weight: var(--font-weight-semibold);
    min-block-size: var(--touch-target-min);
    text-decoration: underline;
  }

  summary::-webkit-details-marker { display: none; }

  summary:focus-visible {
    border-radius: var(--border-radius-sm);
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }

  .links {
    column-gap: var(--spacing-lg);
    display: flex;
    flex-wrap: wrap;
  }

  .links :global(a) {
    align-items: center;
    display: inline-flex;
    min-block-size: var(--touch-target-min);
  }

  /* Wide layout: no toggle, everything shows. Browsers without ::details-content keep the toggle. */
  @supports selector(::details-content) {
    @media (min-width: 1024px) {
      .intro { margin-block-end: var(--spacing-lg); }

      summary { display: none; }

      details::details-content {
        content-visibility: visible;
        display: block;
      }
    }
  }
</style>
