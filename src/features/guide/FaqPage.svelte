<script lang="ts">
  import { onMount } from 'svelte';
  import { navigate } from '../../router';
  import { t } from '../../i18n';
  import { Details } from '@ui';

  onMount(() => {
    document.title = $t.faq.docTitle;
  });
</script>

<article class="faq-page">
  <div class="container">
    <header class="faq-header">
      <span class="eyebrow">{$t.faq.eyebrow}</span>
      <h1>{$t.faq.heading}</h1>
      <p class="lead">{$t.faq.lead}</p>
    </header>

    <section class="faq-section">
      <h2 class="section-title">{$t.faq.sectionGettingStarted}</h2>

      <Details label={$t.faq.q1Summary}>
        <p class="faq-answer">{$t.faq.q1Answer}</p>
      </Details>

      <Details label={$t.faq.q2Summary}>
        <p class="faq-answer">{$t.faq.q2Answer}</p>
      </Details>

      <Details label={$t.faq.q3Summary}>
        <p class="faq-answer">{$t.faq.q3Answer}</p>
      </Details>

      <Details label={$t.faq.q4Summary}>
        <p class="faq-answer">{$t.faq.q4Answer}</p>
      </Details>
    </section>

    <section class="faq-section">
      <h2 class="section-title">{$t.faq.sectionRaceDay}</h2>

      <Details label={$t.faq.q5Summary}>
        <p class="faq-answer">{$t.faq.q5Answer}</p>
      </Details>

      <Details label={$t.faq.q6Summary}>
        <p class="faq-answer">{$t.faq.q6Answer}</p>
      </Details>

      <Details label={$t.faq.q7Summary}>
        <p class="faq-answer">{$t.faq.q7Answer}</p>
      </Details>

      <Details label={$t.faq.q8Summary}>
        <p class="faq-answer">{$t.faq.q8Answer}</p>
      </Details>

      <Details label={$t.faq.q9Summary}>
        <p class="faq-answer">{$t.faq.q9Answer}</p>
      </Details>
    </section>

    <section class="faq-section">
      <h2 class="section-title">{$t.faq.sectionLicensing}</h2>

      <Details label={$t.faq.q10Summary}>
        <p class="faq-answer">{$t.faq.q10Answer}</p>
      </Details>

      <Details label={$t.faq.q11Summary}>
        <p class="faq-answer">{$t.faq.q11Answer}</p>
      </Details>

      <Details label={$t.faq.q12Summary}>
        <p class="faq-answer">{$t.faq.q12Answer}</p>
      </Details>

      <Details label={$t.faq.q13Summary}>
        <p class="faq-answer">{$t.faq.q13Answer}</p>
      </Details>
    </section>

    <section class="faq-section">
      <h2 class="section-title">{$t.faq.sectionRankings}</h2>

      <Details label={$t.faq.q14Summary}>
        <p class="faq-answer">{$t.faq.q14Answer}</p>
      </Details>

      <Details label={$t.faq.q15Summary}>
        <p class="faq-answer">{$t.faq.q15Answer}</p>
      </Details>

      <Details label={$t.faq.q16Summary}>
        <p class="faq-answer">{$t.faq.q16Answer}</p>
      </Details>

      <Details label={$t.faq.q17Summary}>
        <p class="faq-answer">{$t.faq.q17Answer}</p>
      </Details>
    </section>

    <section class="cta-section">
      <h2>{$t.faq.ctaTitle}</h2>
      <p>{$t.faq.ctaBody}</p>
      <div class="cta-actions">
        <button class="btn-primary" onclick={() => navigate('/')}>{$t.faq.ctaCalendar}</button>
        <button class="btn-secondary" onclick={() => navigate('/guide')}>{$t.faq.ctaGuide}</button>
      </div>
    </section>
  </div>
</article>

<style>
  .faq-page {
    padding-block: var(--spacing-2xl);
    padding-inline: var(--spacing-lg);
    min-height: 60vh;
  }

  .container {
    max-width: 800px;
    margin-inline: auto;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-2xl);
  }

  .faq-header {
    text-align: center;
    padding-block-end: var(--spacing-lg);
    border-block-end: 1px solid var(--color-border);
  }

  .eyebrow {
    display: inline-block;
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--color-primary);
    background-color: var(--color-primary-light);
    padding-block: var(--spacing-xxs);
    padding-inline: var(--spacing-sm);
    border-radius: var(--border-radius-full);
    margin-block-end: var(--spacing-sm);
  }

  .faq-header h1 {
    font-size: clamp(2rem, 4vw, 2.75rem);
    font-weight: var(--font-weight-bold);
    color: var(--color-text-primary);
    line-height: var(--line-height-tight);
    margin: 0 0 var(--spacing-md);
  }

  .lead {
    font-size: var(--font-size-lg);
    color: var(--color-text-secondary);
    line-height: var(--line-height-relaxed);
    max-width: 640px;
    margin-inline: auto;
  }

  .faq-section {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
  }

  .section-title {
    font-size: var(--font-size-xl);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
    line-height: var(--line-height-tight);
    margin-block-end: var(--spacing-sm);
    padding-block-end: var(--spacing-xs);
    border-block-end: 2px solid var(--color-primary-light);
  }

  .faq-answer {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
    line-height: var(--line-height-relaxed);
    margin: 0;
  }

  .cta-section {
    background-color: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-lg);
    padding: var(--spacing-xl);
    text-align: center;
  }

  .cta-section h2 {
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
    margin-block-end: var(--spacing-md);
    line-height: var(--line-height-tight);
  }

  .cta-section p {
    font-size: var(--font-size-base);
    color: var(--color-text-secondary);
    line-height: var(--line-height-relaxed);
  }

  .cta-actions {
    display: flex;
    gap: var(--spacing-md);
    justify-content: center;
    flex-wrap: wrap;
    margin-block-start: var(--spacing-lg);
  }

  .btn-primary {
    padding: var(--spacing-sm) var(--spacing-lg);
    background-color: var(--color-primary);
    color: var(--color-text-on-accent);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    border-radius: var(--border-radius-md);
    cursor: pointer;
    transition: background-color var(--transition-fast);
  }

  .btn-primary:hover {
    background-color: var(--color-primary-hover);
  }

  .btn-secondary {
    padding: var(--spacing-sm) var(--spacing-lg);
    background-color: transparent;
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
    cursor: pointer;
    transition: border-color var(--transition-fast), color var(--transition-fast);
  }

  .btn-secondary:hover {
    border-color: var(--color-text-muted);
    color: var(--color-text-primary);
  }

  @media (max-width: 640px) {
    .faq-header h1 {
      font-size: var(--font-size-3xl);
    }

    .cta-actions {
      flex-direction: column;
    }

    .btn-primary,
    .btn-secondary {
      width: 100%;
    }
  }
</style>
