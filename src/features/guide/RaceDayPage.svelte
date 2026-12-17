<script lang="ts">
  import { Link } from '@ui';
  import { onMount } from 'svelte';
  import { t } from '../../i18n';

  onMount(() => {
    document.title = $t.raceDay.docTitle;
  });
</script>

<article class="raceday-page">
  <div class="container">
    <header class="raceday-header">
      <span class="eyebrow">{$t.raceDay.eyebrow}</span>
      <h1>{$t.raceDay.heading}</h1>
      <p class="lead">{$t.raceDay.lead}</p>
    </header>

    <nav class="toc" aria-label={$t.raceDay.tocLabel}>
      <h2 class="toc-title">{$t.raceDay.tocTitle}</h2>
      <ol>
        <li><a href="#before-race-day">{$t.raceDay.beforeTitle}</a></li>
        <li><a href="#arrival-warmup">{$t.raceDay.arrivalTitle}</a></li>
        <li><a href="#race-format">{$t.raceDay.formatTitle}</a></li>
        <li><a href="#nutrition">{$t.raceDay.nutritionTitle}</a></li>
        <li><a href="#post-race">{$t.raceDay.postRaceTitle}</a></li>
        <li><a href="#parents-tips">{$t.raceDay.parentsTitle}</a></li>
        <li><a href="#weather">{$t.raceDay.weatherTitle}</a></li>
      </ol>
    </nav>

    <section id="before-race-day">
      <h2>{$t.raceDay.beforeTitle}</h2>
      <p>{$t.raceDay.beforeIntro}</p>

      <h3>{$t.raceDay.nightBeforeHeading}</h3>
      <ul class="checklist">
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.nightBefore1}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.nightBefore2}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.nightBefore3}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.nightBefore4}</span>
        </li>
      </ul>

      <h3>{$t.raceDay.bikeCheckHeading}</h3>
      <ul class="checklist">
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.bikeCheck1}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.bikeCheck2}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.bikeCheck3}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.bikeCheck4}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.bikeCheck5}</span>
        </li>
      </ul>

      <h3>{$t.raceDay.packingHeading}</h3>
      <ul class="checklist">
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.packing1}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.packing2}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.packing3}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.packing4}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.packing5}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.packing6}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.packing7}</span>
        </li>
      </ul>
    </section>

    <section id="arrival-warmup">
      <h2>{$t.raceDay.arrivalTitle}</h2>
      <p>{$t.raceDay.arrivalIntro}</p>

      <div class="timeline">
        <div class="timeline-item">
          <div class="timeline-number">1</div>
          <div class="timeline-content">
            <h3>{$t.raceDay.timelineArriveHeading}</h3>
            <p>{$t.raceDay.timelineArriveDesc}</p>
          </div>
        </div>
        <div class="timeline-item">
          <div class="timeline-number">2</div>
          <div class="timeline-content">
            <h3>{$t.raceDay.timelineSignInHeading}</h3>
            <p>{$t.raceDay.timelineSignInDesc}</p>
          </div>
        </div>
        <div class="timeline-item">
          <div class="timeline-number">3</div>
          <div class="timeline-content">
            <h3>{$t.raceDay.timelinePracticeHeading}</h3>
            <p>{$t.raceDay.timelinePracticeDesc}</p>
          </div>
        </div>
        <div class="timeline-item">
          <div class="timeline-number">4</div>
          <div class="timeline-content">
            <h3>{$t.raceDay.timelineWarmupHeading}</h3>
            <p>{$t.raceDay.timelineWarmupDesc}</p>
          </div>
        </div>
        <div class="timeline-item">
          <div class="timeline-number">5</div>
          <div class="timeline-content">
            <h3>{$t.raceDay.timelineStagingHeading}</h3>
            <p>{$t.raceDay.timelineStagingDesc}</p>
          </div>
        </div>
      </div>
    </section>

    <section id="race-format">
      <h2>{$t.raceDay.formatTitle}</h2>
      <p>{$t.raceDay.formatIntro}</p>

      <div class="format-grid">
        <div class="format-card">
          <h3>{$t.raceDay.motosHeading}</h3>
          <p>{$t.raceDay.motosDesc}</p>
        </div>
        <div class="format-card">
          <h3>{$t.raceDay.semisHeading}</h3>
          <p>{$t.raceDay.semisDesc}</p>
        </div>
        <div class="format-card">
          <h3>{$t.raceDay.finalsHeading}</h3>
          <p>{$t.raceDay.finalsDesc}</p>
        </div>
      </div>

      <p>{$t.raceDay.formatGateNote}</p>
      <p>{$t.raceDay.formatPointsNote}</p>
    </section>

    <section id="nutrition">
      <h2>{$t.raceDay.nutritionTitle}</h2>
      <p>{$t.raceDay.nutritionIntro}</p>

      <h3>{$t.raceDay.nutritionBeforeHeading}</h3>
      <ul class="checklist">
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.nutritionBefore1}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.nutritionBefore2}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.nutritionBefore3}</span>
        </li>
      </ul>

      <h3>{$t.raceDay.nutritionDuringHeading}</h3>
      <ul class="checklist">
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.nutritionDuring1}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.nutritionDuring2}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.nutritionDuring3}</span>
        </li>
      </ul>

      <h3>{$t.raceDay.hydrationHeading}</h3>
      <p>{$t.raceDay.hydrationDesc}</p>
    </section>

    <section id="post-race">
      <h2>{$t.raceDay.postRaceTitle}</h2>
      <p>{$t.raceDay.postRaceIntro}</p>

      <ul class="checklist">
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.postRace1}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.postRace2}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.postRace3}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.postRace4}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.postRace5}</span>
        </li>
      </ul>
    </section>

    <section id="parents-tips">
      <h2>{$t.raceDay.parentsTitle}</h2>
      <p>{$t.raceDay.parentsIntro}</p>

      <ul class="checklist">
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.parentsTip1}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.parentsTip2}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.parentsTip3}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.parentsTip4}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.parentsTip5}</span>
        </li>
        <li>
          <span class="checklist-icon" aria-hidden="true">&#9745;</span>
          <span>{$t.raceDay.parentsTip6}</span>
        </li>
      </ul>
    </section>

    <section id="weather">
      <h2>{$t.raceDay.weatherTitle}</h2>
      <p>{$t.raceDay.weatherIntro}</p>

      <div class="weather-grid">
        <div class="weather-card">
          <h3>{$t.raceDay.weatherRainHeading}</h3>
          <p>{$t.raceDay.weatherRainDesc}</p>
        </div>
        <div class="weather-card">
          <h3>{$t.raceDay.weatherColdHeading}</h3>
          <p>{$t.raceDay.weatherColdDesc}</p>
        </div>
        <div class="weather-card">
          <h3>{$t.raceDay.weatherHeatHeading}</h3>
          <p>{$t.raceDay.weatherHeatDesc}</p>
        </div>
        <div class="weather-card">
          <h3>{$t.raceDay.weatherWindHeading}</h3>
          <p>{$t.raceDay.weatherWindDesc}</p>
        </div>
      </div>

      <p>{$t.raceDay.weatherTip}</p>
    </section>

    <section class="cta-section">
      <h2>{$t.raceDay.ctaTitle}</h2>
      <p>{$t.raceDay.ctaBody}</p>
      <div class="cta-actions">
        <Link variant="primary" href="/">{$t.raceDay.ctaCalendar}</Link>
        <Link variant="secondary" href="/guide">{$t.raceDay.ctaGuide}</Link>
      </div>
    </section>
  </div>
</article>

<style>
  .raceday-page {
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

  /* Header */
  .raceday-header {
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

  .raceday-header h1 {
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

  /* Table of Contents */
  .toc {
    background-color: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-lg);
    padding: var(--spacing-lg);
  }

  .toc-title {
    color: var(--color-text-primary);
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-semibold);
    margin-block-end: var(--spacing-md);
  }

  .toc ol {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
    list-style: decimal;
    padding-inline-start: var(--spacing-lg);
  }

  .toc a {
    color: var(--color-primary);
    font-size: var(--font-size-sm);
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .toc a:hover {
    color: var(--color-primary-dark);
  }

  /* Section headings */
  section h2 {
    color: var(--color-text-primary);
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-semibold);
    line-height: var(--line-height-tight);
    margin-block-end: var(--spacing-md);
  }

  section h3 {
    color: var(--color-text-primary);
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-medium);
    line-height: var(--line-height-tight);
    margin-block: var(--spacing-lg) var(--spacing-sm);
  }

  /* Card headings (formerly h4, now h3 to keep the heading order) */
  .timeline-content h3,
  .format-card h3,
  .weather-card h3 {
    color: var(--color-text-primary);
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-semibold);
    margin-block: 0 var(--spacing-xs);
  }

  section p {
    color: var(--color-text-secondary);
    font-size: var(--font-size-base);
    line-height: var(--line-height-relaxed);
    margin-block-end: var(--spacing-md);
  }

  /* Checklist */
  .checklist {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
    list-style: none;
    margin-block-end: var(--spacing-md);
    padding-inline-start: 0;
  }

  .checklist li {
    align-items: flex-start;
    color: var(--color-text-secondary);
    display: flex;
    font-size: var(--font-size-base);
    gap: var(--spacing-sm);
    line-height: var(--line-height-relaxed);
  }

  .checklist-icon {
    color: var(--color-primary);
    flex-shrink: 0;
    font-size: var(--font-size-lg);
    line-height: 1.4;
  }

  /* Timeline */
  .timeline {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
    margin-block: var(--spacing-lg);
    padding-inline-start: var(--spacing-sm);
  }

  .timeline-item {
    align-items: flex-start;
    display: flex;
    gap: var(--spacing-md);
    position: relative;
  }

  .timeline-item:not(:last-child)::after {
    background-color: var(--color-primary-light);
    content: '';
    height: calc(100% + var(--spacing-md));
    inset-block-start: 36px;
    inset-inline-start: 17px;
    position: absolute;
    width: 2px;
  }

  .timeline-number {
    align-items: center;
    background-color: var(--color-primary);
    border-radius: var(--border-radius-full);
    color: var(--color-text-on-accent);
    display: flex;
    flex-shrink: 0;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-bold);
    height: 36px;
    justify-content: center;
    min-width: 36px;
    position: relative;
    z-index: 1;
  }

  .timeline-content {
    flex: 1;
    padding-block-start: var(--spacing-xs);
  }

  .timeline-content h3 {
    margin-block-end: var(--spacing-xs);
  }

  .timeline-content p {
    font-size: var(--font-size-sm);
    margin-block-end: 0;
  }

  /* Format grid */
  .format-grid {
    display: grid;
    gap: var(--spacing-md);
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    margin-block: var(--spacing-lg);
  }

  .format-card {
    background-color: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
    padding: var(--spacing-md);
  }

  .format-card h3 {
    color: var(--color-primary);
    margin-block-end: var(--spacing-xs);
  }

  .format-card p {
    font-size: var(--font-size-sm);
    margin-block-end: 0;
  }

  /* Weather grid */
  .weather-grid {
    display: grid;
    gap: var(--spacing-md);
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    margin-block: var(--spacing-lg);
  }

  .weather-card {
    background-color: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
    padding: var(--spacing-md);
  }

  .weather-card h3 {
    color: var(--color-text-primary);
    margin-block-end: var(--spacing-xs);
  }

  .weather-card p {
    font-size: var(--font-size-sm);
    margin-block-end: 0;
  }

  /* CTA section */
  .cta-section {
    background-color: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-lg);
    padding: var(--spacing-xl);
    text-align: center;
  }

  .cta-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-md);
    justify-content: center;
    margin-block-start: var(--spacing-lg);
  }

  /* Responsive */
  @media (max-width: 640px) {
    .raceday-header h1 {
      font-size: var(--font-size-3xl);
    }

    .format-grid,
    .weather-grid {
      grid-template-columns: 1fr;
    }

    .cta-actions {
      flex-direction: column;
    }
  }
</style>
