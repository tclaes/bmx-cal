<script lang="ts">
  import PageMeta from '@layout/PageMeta.svelte';
  import NewsPage from '@features/news/NewsPage.svelte';
  import type { NewsArticle } from '@types';

  let { data }: { data: { articles: NewsArticle[] } } = $props();
</script>

<PageMeta path="/news" />

<NewsPage initialArticles={data.articles} />
