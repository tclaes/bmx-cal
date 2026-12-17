<script lang="ts">
  import { onMount } from 'svelte';
  import { t } from '../../i18n';
  import { Details, Link } from '@ui';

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
        <Link variant="primary" href="/">{$t.faq.ctaCalendar}</Link>
        <Link variant="secondary" href="/guide">{$t.faq.ctaGuide}</Link>
      </div>
    </section>
  </div>
</article>

<style>
  .faq-page {
    min-height: 60vh;
    padding-block: var(--spacing-2xl);
    padding-inline: var(--spacing-lg);
  }

  .container {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-2xl);
    margin-inline: auto;
    max-width: 800px;
  }

  .faq-header {
    border-block-end: 1px solid var(--color-border);
    padding-block-end: var(--spacing-lg);
    text-align: center;
  }

  .eyebrow {
    background-color: var(--color-primary-light);
    border-radius: var(--border-radius-full);
    color: var(--color-primary);
    display: inline-block;
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
    letter-spacing: 0.08em;
    margin-block-end: var(--spacing-sm);
    padding-block: var(--spacing-xxs);
    padding-inline: var(--spacing-sm);
    text-transform: uppercase;
  }

  .faq-header h1 {
    color: var(--color-text-primary);
    font-size: clamp(2rem, 4vw, 2.75rem);
    font-weight: var(--font-weight-bold);
    line-height: var(--line-height-tight);
    margin: 0 0 var(--spacing-md);
  }

  .lead {
    color: var(--color-text-secondary);
    font-size: var(--font-size-lg);
    line-height: var(--line-height-relaxed);
    margin-inline: auto;
    max-width: 640px;
  }

  .faq-section {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
  }

  .section-title {
    border-block-end: 2px solid var(--color-primary-light);
    color: var(--color-text-primary);
    font-size: var(--font-size-xl);
    font-weight: var(--font-weight-semibold);
    line-height: var(--line-height-tight);
    margin-block-end: var(--spacing-sm);
    padding-block-end: var(--spacing-xs);
  }

  .faq-answer {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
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
    color: var(--color-text-primary);
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-semibold);
    line-height: var(--line-height-tight);
    margin-block-end: var(--spacing-md);
  }

  .cta-section p {
    color: var(--color-text-secondary);
    font-size: var(--font-size-base);
    line-height: var(--line-height-relaxed);
  }

  .cta-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-md);
    justify-content: center;
    margin-block-start: var(--spacing-lg);
  }

  @media (max-width: 640px) {
    .faq-header h1 {
      font-size: var(--font-size-3xl);
    }

    .cta-actions {
      flex-direction: column;
    }
  }
</style>
