<script lang="ts">
  import { Skeleton } from '@ui';

  let { titleWidth = '70%' }: { titleWidth?: string } = $props();
</script>

<!-- Same columns and text sizes as RaceRow (narrow layout): date, rail, title and meta line. -->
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

<style>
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
</style>
