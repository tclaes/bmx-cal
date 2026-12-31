<script lang="ts">
  import { Link } from '@ui';
  import { localHref, locale, t } from '../../i18n';
  import { tracksByProvince, type Province, type Track } from './tracks';

  const provinces = Object.entries(tracksByProvince) as [Province, Track[]][];
</script>

<article class="tracks-page">
  <div class="container">
    <header class="tracks-header">
      <span class="eyebrow">{$t.tracks.eyebrow}</span>
      <h1>{$t.tracks.heading}</h1>
      <p class="lead">{$t.tracks.lead}</p>
    </header>

    <section class="intro-section">
      <h2>{$t.tracks.introTitle}</h2>
      <p>{$t.tracks.introP1}</p>
      <p>{$t.tracks.introP2}</p>
      <p>{$t.tracks.introP3}</p>
    </section>

    <section class="features-section">
      <h2>{$t.tracks.featuresTitle}</h2>
      <p>{$t.tracks.featuresIntro}</p>
      <dl class="features-list">
        <dt>{$t.tracks.featureStartHill}</dt>
        <dd>{$t.tracks.featureStartHillDesc}</dd>
        <dt>{$t.tracks.featureStraights}</dt>
        <dd>{$t.tracks.featureStraightsDesc}</dd>
        <dt>{$t.tracks.featureJumps}</dt>
        <dd>{$t.tracks.featureJumpsDesc}</dd>
        <dt>{$t.tracks.featureBerms}</dt>
        <dd>{$t.tracks.featureBermsDesc}</dd>
        <dt>{$t.tracks.featureGate}</dt>
        <dd>{$t.tracks.featureGateDesc}</dd>
        <dt>{$t.tracks.featureFinish}</dt>
        <dd>{$t.tracks.featureFinishDesc}</dd>
      </dl>
    </section>

    <section class="tracks-section">
      <h2>{$t.tracks.listTitle}</h2>
      <p>{$t.tracks.listIntro}</p>
      <div class="tracks-grid">
        {#each provinces as [province, tracks] (province)}
          <div class="province-card">
            <h3 class="province-name">{$t.tracks.provinces[province]}</h3>
            <ul class="track-list">
              {#each tracks as { place, clubs, indoor }}
                <li class="track">
                  <span class="track-place">
                    {typeof place === 'string' ? place : place[$locale]}{#if indoor}&nbsp;({$t.tracks.indoor}){/if}
                  </span>
                  {#each clubs as club (club.url)}
                    <Link class="club-link" href={club.url}>{club.name}</Link>
                  {/each}
                </li>
              {/each}
            </ul>
          </div>
        {/each}
      </div>
    </section>

    <section class="cta-section">
      <h2>{$t.tracks.ctaTitle}</h2>
      <p>{$t.tracks.ctaBody}</p>
      <div class="cta-actions">
        <Link variant="primary" href={$localHref('/')}>{$t.tracks.ctaCalendar}</Link>
        <Link variant="secondary" href={$localHref('/guide')}>{$t.tracks.ctaGuide}</Link>
      </div>
    </section>
  </div>
</article>

<style>
  .tracks-page {
    min-height: 60vh;
    padding-block: var(--spacing-2xl);
    padding-inline: var(--spacing-lg);
  }

  .container {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-2xl);
    margin-inline: auto;
    max-width: 960px;
  }

  .tracks-header {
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

  .tracks-header h1 {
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

  .intro-section h2,
  .features-section h2,
  .tracks-section h2 {
    color: var(--color-text-primary);
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-semibold);
    line-height: var(--line-height-tight);
    margin-block-end: var(--spacing-md);
  }

  .intro-section p,
  .features-section p,
  .tracks-section > p {
    color: var(--color-text-secondary);
    font-size: var(--font-size-base);
    line-height: var(--line-height-relaxed);
    margin-block-end: var(--spacing-md);
  }

  .features-list {
    display: grid;
    gap: var(--spacing-md);
    margin-block-start: var(--spacing-lg);
  }

  .features-list dt {
    color: var(--color-text-primary);
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-semibold);
  }

  .features-list dd {
    border-inline-start: 3px solid var(--color-primary-light);
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    line-height: var(--line-height-relaxed);
    margin-block-end: var(--spacing-sm);
    margin-inline-start: 0;
    padding-inline-start: var(--spacing-md);
  }

  .tracks-grid {
    display: grid;
    gap: var(--spacing-lg);
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    margin-block-start: var(--spacing-lg);
  }

  .province-card {
    align-self: start;
    background-color: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-lg);
    padding: var(--spacing-lg);
  }

  .province-name {
    color: var(--color-text-primary);
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    line-height: var(--line-height-tight);
    margin: 0 0 var(--spacing-sm);
  }

  .track-list {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .track {
    align-items: center;
    border-block-start: 1px solid var(--color-border);
    column-gap: var(--spacing-md);
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
  }

  .track-place {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
  }

  .track :global(.club-link) {
    align-items: center;
    display: inline-flex;
    font-size: var(--font-size-sm);
    min-block-size: var(--touch-target-min);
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
    margin-block-end: var(--spacing-md);
  }

  .cta-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-md);
    justify-content: center;
    margin-block-start: var(--spacing-lg);
  }

  @media (max-width: 640px) {
    .tracks-header h1 {
      font-size: var(--font-size-3xl);
    }

    .tracks-grid {
      grid-template-columns: 1fr;
    }

    .cta-actions {
      flex-direction: column;
    }
  }
</style>
