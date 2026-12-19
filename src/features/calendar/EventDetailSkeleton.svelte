<script lang="ts">
  import { Skeleton } from '@ui';
</script>

<!-- Same text sizes as EventDetailHeader and EventDetailFacts, so the race replaces it in place. -->
<div class="head">
  <Skeleton shape="block" width="3rem" height="1.5rem" />
  <span class="type-name"><Skeleton width="8rem" /></span>
</div>
<div class="title"><Skeleton width="80%" /></div>
<div class="facts">
  <span class="label"><Skeleton width="4rem" /></span>
  <span class="value"><Skeleton width="12rem" /></span>
  <span class="label"><Skeleton width="5rem" /></span>
  <span class="value"><Skeleton width="9rem" /></span>
</div>

<style>
  .head {
    align-items: center;
    display: flex;
    gap: var(--spacing-sm);
  }

  .type-name { flex: 1; }

  .title {
    font-family: var(--font-family-heading);
    font-size: var(--font-size-4xl);
    line-height: var(--line-height-tight);
  }

  .facts {
    display: flex;
    flex-direction: column;
  }

  .label {
    font-size: var(--font-size-sm);
  }

  .value {
    font-size: var(--font-size-lg);
  }

  .value + .label {
    margin-block-start: var(--spacing-sm);
  }

  @media (min-width: 768px) {
    .title { font-size: 48px; }
  }
</style>
