<script lang="ts">
  import { Skeleton } from '@ui';
  import { t } from '../../i18n';

  const titleWidths = ['70%', '55%', '80%', '60%'];
</script>

<!-- The type chips and race rows of MyEventsPage (narrow RaceRow layout), in the place they take once
     loaded, so the list does not move when it arrives. -->
<div aria-busy="true">
  <div class="types" aria-hidden="true">
    <span class="types-label">{$t.myEvents.selectByType}</span>
    <div class="chips">
      {#each ['6rem', '7rem', '5rem'] as width, index (index)}
        <Skeleton shape="block" {width} height="var(--touch-target-min)" />
      {/each}
    </div>
  </div>

  {#each titleWidths as titleWidth, index (index)}
    <div class="row">
      <div class="when">
        <span class="day"><Skeleton width="2.25rem" /></span>
        <span class="month"><Skeleton width="2rem" /></span>
      </div>
      <div class="content">
        <span class="title"><Skeleton width={titleWidth} /></span>
        <span class="meta"><Skeleton width="45%" /></span>
      </div>
    </div>
  {/each}
</div>

<style>
  .types {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-sm-plus);
    margin-block-end: var(--spacing-md);
  }

  .types-label {
    color: var(--color-text-secondary);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-xs);
  }

  .row {
    column-gap: var(--spacing-md);
    display: grid;
    grid-template-columns: 3.5rem 1.25rem minmax(0, 1fr);
    padding-block: var(--spacing-md);
  }

  .when {
    align-items: center;
    display: flex;
    flex-direction: column;
    font-family: var(--font-family-heading);
    gap: var(--spacing-xs);
    line-height: 1;
  }

  .day { font-size: var(--font-size-3xl); }
  .month { font-size: var(--font-size-sm); }

  .content {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
    grid-column: 3;
  }

  .title {
    font-family: var(--font-family-heading);
    font-size: clamp(var(--font-size-xl), 5.5vw, var(--font-size-2xl));
    line-height: var(--line-height-tight);
  }

  .meta { font-size: var(--font-size-base); }

  @media (max-width: 640px) {
    .types {
      align-items: flex-start;
      flex-direction: column;
    }
  }
</style>
