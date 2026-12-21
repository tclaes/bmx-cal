<script lang="ts">
  import { Skeleton } from '@ui';
</script>

<!-- Same blocks and text sizes as the article in NewsArticlePage, so it replaces this in place. -->
<div class="article" aria-busy="true">
  <div class="back"><Skeleton shape="block" width="9rem" height="var(--touch-target-min)" /></div>
  <div class="header">
    <div class="date"><Skeleton width="10rem" /></div>
    <div class="title"><Skeleton width="85%" /><Skeleton width="55%" /></div>
    <div class="excerpt"><Skeleton /><Skeleton width="70%" /></div>
  </div>
  <div class="content">
    <Skeleton /><Skeleton /><Skeleton width="90%" /><Skeleton width="60%" />
  </div>
</div>

<style>
  .back {
    margin-block-end: var(--spacing-lg);
  }

  .header {
    border-block-end: 1px solid var(--color-border);
    margin-block-end: var(--spacing-xl);
    padding-block-end: var(--spacing-lg);
  }

  .date {
    font-size: var(--font-size-sm);
    margin-block-end: var(--spacing-sm);
  }

  .title {
    font-size: var(--font-size-4xl);
    line-height: 1.2;
    margin-block-end: var(--spacing-sm);
  }

  .excerpt {
    font-size: var(--font-size-lg);
    line-height: 1.5;
  }

  .content {
    line-height: 1.7;
  }

  @media (max-width: 640px) {
    .title {
      font-size: var(--font-size-3xl);
    }
  }
</style>
