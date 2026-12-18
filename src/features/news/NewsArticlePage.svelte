<script lang="ts">
  import { untrack } from 'svelte';
  import { NewsService } from '@core/services';
  import { navigate, routeParams } from '../../router';
  import { toUserMessage, formatLongDate, localizeArticle } from '@shared/utils';
  import { locale, t } from '../../i18n';
  import { LoadingSpinner, Alert, Button } from '@ui';
  import type { NewsArticle } from '@types';

  let loaded = $state<NewsArticle | null>(null);
  let article = $derived(loaded && localizeArticle(loaded, $locale));
  let loading = $state(true);
  let notFound = $state(false);
  let failure = $state<{ cause: unknown } | null>(null);
  // Derived, so a language switch also translates a message that is already shown.
  let error = $derived(
    notFound ? $t.news.notFound : failure ? toUserMessage(failure.cause, $t.news.articleFailed) : '',
  );

  async function loadArticle(next: string) {
    loading = true;
    notFound = false;
    failure = null;
    try {
      const result = await NewsService.getArticleBySlug(next);
      if (next !== slug) return;
      loaded = result;
      notFound = !result;
    } catch (err) {
      if (next !== slug) return;
      loaded = null;
      failure = { cause: err };
    }
    loading = false;
  }

  function escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function renderContent(content: string): string {
    let html = escapeHtml(content)
      .replace(/^# (.+)$/gm, '<h1 class="md-h1">$1</h1>')
      .replace(/^## (.+)$/gm, '<h2 class="md-h2">$1</h2>')
      .replace(/^### (.+)$/gm, '<h3 class="md-h3">$1</h3>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/\n\n/g, '</p><p class="md-p">')
      .replace(/^- (.+)$/gm, '<li class="md-li">$1</li>');

    if (!html.startsWith('<h1') && !html.startsWith('<h2') && !html.startsWith('<h3')) {
      html = '<p class="md-p">' + html + '</p>';
    }

    return html;
  }

  let slug = $derived($routeParams.slug);

  // The component is reused between articles, so load on every change of slug.
  $effect(() => {
    const next = slug;
    if (next) untrack(() => loadArticle(next));
  });
</script>

<div class="article-page">
  <div class="article-container">
    {#if loading}
      <div class="article-loading"><LoadingSpinner size="lg" /></div>
    {:else if error}
      <Alert type="danger" message={error} />
      <div class="article-back">
        <Button variant="ghost" size="sm" href="/news">{$t.news.back}</Button>
      </div>
    {:else if article}
      <div class="article-back">
        <Button variant="ghost" size="sm" href="/news">{$t.news.back}</Button>
      </div>

      <header class="article-header">
        <div class="article-meta">
          <span class="article-date">{formatLongDate(article.published_at ?? '')}</span>
          <span class="article-author">{article.author}</span>
        </div>
        <h1 class="article-title">{article.title}</h1>
        {#if article.excerpt}
          <p class="article-excerpt">{article.excerpt}</p>
        {/if}
      </header>

      <div class="article-content">
        {@html renderContent(article.content)}
      </div>

      <div class="article-footer">
        <Button variant="ghost" size="sm" href="/news">{$t.news.back}</Button>
      </div>
    {/if}
  </div>
</div>

<style>
  .article-page {
    background: var(--color-bg-secondary);
    min-height: 60vh;
    padding: var(--spacing-xl) var(--spacing-md);
  }

  .article-container {
    margin: 0 auto;
    max-width: 720px;
  }

  .article-loading {
    display: flex;
    justify-content: center;
    padding: var(--spacing-3xl) 0;
  }

  .article-back {
    margin-bottom: var(--spacing-lg);
  }

  .article-header {
    border-bottom: 1px solid var(--color-border);
    margin-bottom: var(--spacing-xl);
    padding-bottom: var(--spacing-lg);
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

  .article-title {
    color: var(--color-text-primary);
    font-size: var(--font-size-4xl);
    font-weight: var(--font-weight-bold);
    line-height: 1.2;
    margin: 0 0 var(--spacing-sm);
  }

  .article-excerpt {
    color: var(--color-text-secondary);
    font-size: var(--font-size-lg);
    line-height: 1.5;
    margin: 0;
  }

  .article-content {
    color: var(--color-text-primary);
    line-height: 1.7;
  }

  .article-content :global(.md-h1) {
    font-size: var(--font-size-3xl);
    font-weight: var(--font-weight-bold);
    line-height: 1.2;
    margin: var(--spacing-2xl) 0 var(--spacing-md);
  }

  .article-content :global(.md-h2) {
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-semibold);
    line-height: 1.3;
    margin: var(--spacing-xl) 0 var(--spacing-sm);
  }

  .article-content :global(.md-h3) {
    font-size: var(--font-size-xl);
    font-weight: var(--font-weight-semibold);
    line-height: 1.3;
    margin: var(--spacing-lg) 0 var(--spacing-sm);
  }

  .article-content :global(.md-p) {
    color: var(--color-text-secondary);
    font-size: var(--font-size-base);
    margin: 0 0 var(--spacing-md);
  }

  .article-content :global(.md-li) {
    color: var(--color-text-secondary);
    font-size: var(--font-size-base);
    list-style: none;
    margin: 0 0 var(--spacing-xs);
    padding-left: var(--spacing-md);
    position: relative;
  }

  .article-content :global(.md-li)::before {
    color: var(--color-text-muted);
    content: '—';
    left: 0;
    position: absolute;
  }

  .article-content :global(strong) {
    color: var(--color-text-primary);
    font-weight: var(--font-weight-semibold);
  }

  .article-footer {
    border-top: 1px solid var(--color-border);
    margin-top: var(--spacing-2xl);
    padding-top: var(--spacing-lg);
  }

  @media (max-width: 640px) {
    .article-page {
      padding: var(--spacing-lg) var(--spacing-sm);
    }

    .article-title {
      font-size: var(--font-size-3xl);
    }
  }
</style>
