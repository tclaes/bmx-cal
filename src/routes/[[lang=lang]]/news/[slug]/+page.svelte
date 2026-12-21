<script lang="ts">
  import PageMeta from '@layout/PageMeta.svelte';
  import NewsArticlePage from '@features/news/NewsArticlePage.svelte';
  import { page } from '$app/state';
  import { articleLocales } from '@shared/utils';
  import type { NewsArticle } from '@types';

  let { data }: { data: { article: NewsArticle | null } } = $props();
</script>

<NewsArticlePage initialArticle={data.article}>
  {#snippet meta(article)}
    <PageMeta
      path="/news/{page.params.slug}"
      locales={articleLocales(article)}
      title="{article.title} - BMX Kalender"
      description={article.excerpt ?? article.title}
    />
  {/snippet}
</NewsArticlePage>
