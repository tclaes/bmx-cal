<script lang="ts">
  import { onMount } from 'svelte';
  import { NewsService } from '@core/services';
  import { goto } from '$app/navigation';
  import { toUserMessage, formatLongDate, isPlainLeftClick, localizeArticle } from '@shared/utils';
  import { locale, localHref, t } from '../../i18n';
  import { LoadingSpinner, Alert } from '@ui';
  import type { NewsArticle } from '@types';

  // The articles of the last build (prerendered /news). The page shows them at once and swaps in
  // the current list once it has loaded; without them it shows a spinner while loading.
  let { initialArticles = [] }: { initialArticles?: NewsArticle[] } = $props();

  let loaded = $state<NewsArticle[] | null>(null);
  let failure = $state<{ cause: unknown } | null>(null);
  let articles = $derived(loaded ?? initialArticles);
  let loading = $derived(loaded === null && !failure && initialArticles.length === 0);
  let error = $derived(failure ? toUserMessage(failure.cause, $t.news.listFailed) : '');
  let localized = $derived(articles.map((article) => localizeArticle(article, $locale)));

  async function loadArticles() {
    try {
      loaded = await NewsService.getPublishedArticles();
    } catch (err) {
      // Articles from the build stay readable; the error shows only when there is nothing to show.
      if (initialArticles.length === 0) failure = { cause: err };
      else console.warn('[news] Could not refresh the articles; showing those from the last build.', err);
    }
  }

  function handleArticleClick(e: MouseEvent, slug: string) {
    // Modified clicks (new tab or window) are left to the browser.
    if (!isPlainLeftClick(e)) return;
    e.preventDefault();
    goto($localHref(`/news/${slug}`));
  }

  onMount(() => {
    loadArticles();
  });
</script>

<div class="news-page">
  <div class="news-container">
    <header class="news-header">
      <p class="news-eyebrow">{$t.news.eyebrow}</p>
      <h1 class="news-title">{$t.news.title}</h1>
      <p class="news-lead">{$t.news.lead}</p>
    </header>

    {#if loading}
      <div class="news-loading"><LoadingSpinner size="lg" /></div>
    {:else if error}
      <Alert type="danger" message={error} />
    {:else if articles.length === 0}
      <p class="news-empty">{$t.news.empty}</p>
    {:else}
      <div class="articles-list">
        {#each localized as article (article.id)}
          <article class="article-card">
            <div class="article-card-body">
              <div class="article-meta">
                <span class="article-date">{formatLongDate(article.published_at ?? '')}</span>
                <span class="article-author">{article.author}</span>
              </div>
              <h2 class="article-heading"><a class="article-link" href={$localHref(`/news/${article.slug}`)} onclick={(e) => handleArticleClick(e, article.slug)}>{article.title}</a></h2>
              {#if article.excerpt}
                <p class="article-excerpt">{article.excerpt}</p>
              {/if}
              <span class="article-readmore">{$t.news.readMore}</span>
            </div>
          </article>
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  .news-page {
    background: var(--color-bg-secondary);
    min-height: 60vh;
    padding: var(--spacing-xl) var(--spacing-md);
  }

  .news-container {
    margin: 0 auto;
    max-width: 800px;
  }

  .news-header {
    margin-bottom: var(--spacing-2xl);
    text-align: center;
  }

  .news-eyebrow {
    color: var(--color-primary);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    letter-spacing: 0.08em;
    margin: 0 0 var(--spacing-xs);
    text-transform: uppercase;
  }

  .news-title {
    color: var(--color-text-primary);
    font-size: var(--font-size-4xl);
    font-weight: var(--font-weight-bold);
    line-height: 1.2;
    margin: 0 0 var(--spacing-sm);
  }

  .news-lead {
    color: var(--color-text-secondary);
    font-size: var(--font-size-lg);
    line-height: 1.5;
    margin: 0 auto;
    max-width: 600px;
  }

  .news-loading {
    display: flex;
    justify-content: center;
    padding: var(--spacing-3xl) 0;
  }

  .news-empty {
    color: var(--color-text-muted);
    font-size: var(--font-size-lg);
    padding: var(--spacing-3xl) 0;
    text-align: center;
  }

  .articles-list {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-lg);
  }

  .article-card {
    background: var(--color-bg-primary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
    cursor: pointer;
    overflow: hidden;
    position: relative;
    transition: box-shadow 0.2s ease, border-color 0.2s ease, transform 0.15s ease;
  }

  .article-card:hover {
    border-color: var(--color-primary);
    box-shadow: var(--shadow-md);
    transform: translateY(-2px);
  }

  .article-link {
    color: inherit;
    text-decoration: none;
  }

  /* Stretched link: the whole card is the click target */
  .article-link::after {
    content: '';
    inset: 0;
    position: absolute;
  }

  .article-card:focus-within {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }

  .article-card-body {
    padding: var(--spacing-lg) var(--spacing-xl);
  }

  .article-meta {
    align-items: center;
    display: flex;
    gap: var(--spacing-sm);
    margin-bottom: var(--spacing-sm);
  }

  .article-date {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
  }

  .article-author {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }

  .article-author::before {
    content: '·';
    margin-right: var(--spacing-sm);
  }

  .article-heading {
    color: var(--color-text-primary);
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-bold);
    line-height: 1.3;
    margin: 0 0 var(--spacing-sm);
  }

  .article-excerpt {
    color: var(--color-text-secondary);
    font-size: var(--font-size-base);
    line-height: 1.6;
    margin: 0 0 var(--spacing-md);
  }

  .article-readmore {
    color: var(--color-primary);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
  }

  @media (max-width: 640px) {
    .news-page {
      padding: var(--spacing-lg) var(--spacing-sm);
    }

    .news-title {
      font-size: var(--font-size-3xl);
    }

    .article-card-body {
      padding: var(--spacing-md);
    }

    .article-heading {
      font-size: var(--font-size-xl);
    }
  }
</style>
