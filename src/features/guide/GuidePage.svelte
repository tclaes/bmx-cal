<script lang="ts">
  import { Link } from '@ui';
  import { onMount } from 'svelte';
  import { t } from '../../i18n';

  onMount(() => {
    document.title = $t.guide.docTitle;
  });
</script>

<article class="guide-page">
  <div class="container">
    <header class="guide-header">
      <span class="eyebrow">{$t.guide.eyebrow}</span>
      <h1>{$t.guide.heading}</h1>
      <p class="lead">{$t.guide.lead}</p>
    </header>

    <nav class="toc" aria-label={$t.guide.tocLabel}>
      <h2 class="toc-title">{$t.guide.tocTitle}</h2>
      <ol>
        <li><a href="#what-is-bmx">{$t.guide.whatIsBmxTitle}</a></li>
        <li><a href="#event-types">{$t.guide.eventTypesTitle}</a></li>
        <li><a href="#categories">{$t.guide.categoriesTitle}</a></li>
        <li><a href="#season-structure">{$t.guide.seasonTitle}</a></li>
        <li><a href="#getting-started">{$t.guide.gettingStartedTitle}</a></li>
        <li><a href="#registration">{$t.guide.registrationTitle}</a></li>
        <li><a href="#equipment">{$t.guide.equipmentTitle}</a></li>
        <li><a href="#useful-links">{$t.guide.linksTitle}</a></li>
      </ol>
    </nav>

    <section id="what-is-bmx">
      <h2>{$t.guide.whatIsBmxTitle}</h2>
      <p>{$t.guide.whatIsBmxP1}</p>
      <p>{$t.guide.whatIsBmxP2}</p>
    </section>

    <section id="event-types">
      <h2>{$t.guide.eventTypesTitle}</h2>
      <p>{$t.guide.eventTypesIntro}</p>
      <dl class="definition-list">
        <dt>{$t.guide.eventTypeClub}</dt>
        <dd>{$t.guide.eventTypeClubDesc}</dd>
        <dt>{$t.guide.eventTypeRegional}</dt>
        <dd>{$t.guide.eventTypeRegionalDesc}</dd>
        <dt>{$t.guide.eventTypeBelgianCup}</dt>
        <dd>{$t.guide.eventTypeBelgianCupDesc}</dd>
        <dt>{$t.guide.eventTypeChampionship}</dt>
        <dd>{$t.guide.eventTypeChampionshipDesc}</dd>
        <dt>{$t.guide.eventTypeUEC}</dt>
        <dd>{$t.guide.eventTypeUECDesc}</dd>
        <dt>{$t.guide.eventTypeWorldCup}</dt>
        <dd>{$t.guide.eventTypeWorldCupDesc}</dd>
      </dl>
    </section>

    <section id="categories">
      <h2>{$t.guide.categoriesTitle}</h2>
      <p>{$t.guide.categoriesIntro}</p>
      <ul>
        <li>{$t.guide.catCruisers}</li>
        <li>{$t.guide.catBoys}</li>
        <li>{$t.guide.catGirls}</li>
        <li>{$t.guide.catJunior}</li>
        <li>{$t.guide.catElite}</li>
        <li>{$t.guide.catMasters}</li>
      </ul>
    </section>

    <section id="season-structure">
      <h2>{$t.guide.seasonTitle}</h2>
      <p>{$t.guide.seasonP1}</p>
      <p>{$t.guide.seasonP2}</p>
      <p>{$t.guide.seasonP3}</p>
    </section>

    <section id="getting-started">
      <h2>{$t.guide.gettingStartedTitle}</h2>
      <p>{$t.guide.gettingStartedP1}</p>
      <ol class="steps-list">
        <li>{$t.guide.gsStep1}</li>
        <li>{$t.guide.gsStep2}</li>
        <li>{$t.guide.gsStep3}</li>
        <li>{$t.guide.gsStep4}</li>
        <li>{$t.guide.gsStep5}</li>
      </ol>
    </section>

    <section id="registration">
      <h2>{$t.guide.registrationTitle}</h2>
      <p>{$t.guide.registrationP1}</p>
      <p>{$t.guide.registrationP2}</p>
    </section>

    <section id="equipment">
      <h2>{$t.guide.equipmentTitle}</h2>
      <p>{$t.guide.equipmentIntro}</p>
      <ul>
        <li>{$t.guide.equipHelmet}</li>
        <li>{$t.guide.equipGloves}</li>
        <li>{$t.guide.equipJersey}</li>
        <li>{$t.guide.equipPants}</li>
        <li>{$t.guide.equipShoes}</li>
        <li>{$t.guide.equipBike}</li>
      </ul>
    </section>

    <section id="useful-links">
      <h2>{$t.guide.linksTitle}</h2>
      <p>{$t.guide.linksIntro}</p>
      <ul class="links-list">
        <li><a href="https://www.belgiumcycling.be" target="_blank" rel="noopener noreferrer">Belgian Cycling</a> — {$t.guide.linkBelgianCycling}</li>
        <li><a href="https://www.cyclingvlaanderen.be" target="_blank" rel="noopener noreferrer">Cycling Vlaanderen</a> — {$t.guide.linkCyclingVlaanderen}</li>
        <li><a href="https://www.uec.ch" target="_blank" rel="noopener noreferrer">UEC</a> — {$t.guide.linkUEC}</li>
        <li><a href="https://www.uci.org/bmx-racing" target="_blank" rel="noopener noreferrer">UCI BMX Racing</a> — {$t.guide.linkUCI}</li>
      </ul>
    </section>

    <section class="related-section">
      <h2>{$t.guide.relatedTitle}</h2>
      <div class="related-links">
        <Link variant="plain" class="related-card" href="/faq">
          <strong>{$t.guide.relatedFaq}</strong>
          <span>{$t.guide.relatedFaqDesc}</span>
        </Link>
        <Link variant="plain" class="related-card" href="/race-day">
          <strong>{$t.guide.relatedRaceDay}</strong>
          <span>{$t.guide.relatedRaceDayDesc}</span>
        </Link>
        <Link variant="plain" class="related-card" href="/tracks">
          <strong>{$t.guide.relatedTracks}</strong>
          <span>{$t.guide.relatedTracksDesc}</span>
        </Link>
      </div>
    </section>

    <section class="cta-section">
      <h2>{$t.guide.ctaTitle}</h2>
      <p>{$t.guide.ctaBody}</p>
      <div class="cta-actions">
        <Link variant="primary" href="/">{$t.guide.ctaBrowse}</Link>
        <Link variant="secondary" href="/my-events">{$t.guide.ctaCreate}</Link>
      </div>
    </section>
  </div>
</article>

<style>
  .guide-page {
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

  .guide-header {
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

  .guide-header h1 {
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

  section h2 {
    color: var(--color-text-primary);
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-semibold);
    line-height: var(--line-height-tight);
    margin-block-end: var(--spacing-md);
  }

  section p {
    color: var(--color-text-secondary);
    font-size: var(--font-size-base);
    line-height: var(--line-height-relaxed);
    margin-block-end: var(--spacing-md);
  }

  section ul,
  section ol {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
    margin-block-end: var(--spacing-md);
    padding-inline-start: var(--spacing-lg);
  }

  section li {
    color: var(--color-text-secondary);
    font-size: var(--font-size-base);
    line-height: var(--line-height-relaxed);
  }

  .definition-list {
    display: grid;
    gap: var(--spacing-md);
  }

  .definition-list dt {
    color: var(--color-text-primary);
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-semibold);
  }

  .definition-list dd {
    border-inline-start: 3px solid var(--color-primary-light);
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    line-height: var(--line-height-relaxed);
    margin-block-end: var(--spacing-sm);
    margin-inline-start: 0;
    padding-inline-start: var(--spacing-md);
  }

  .steps-list {
    list-style: decimal;
  }

  .links-list a {
    color: var(--color-primary);
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .links-list a:hover {
    color: var(--color-primary-dark);
  }

  .related-section h2 {
    color: var(--color-text-primary);
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-semibold);
    margin-block-end: var(--spacing-md);
  }

  .related-links {
    display: grid;
    gap: var(--spacing-md);
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  }

  .related-links :global(.related-card) {
    background-color: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
    padding: var(--spacing-lg);
    text-decoration: none;
    transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
  }

  .related-links :global(.related-card:hover) {
    border-color: var(--color-primary);
    box-shadow: 0 2px 8px color-mix(in srgb, var(--color-primary) 8%, transparent);
  }

  .related-links strong {
    color: var(--color-primary);
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-semibold);
  }

  .related-links span {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    line-height: var(--line-height-relaxed);
  }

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

  @media (max-width: 640px) {
    .guide-header h1 {
      font-size: var(--font-size-3xl);
    }

    .cta-actions {
      flex-direction: column;
    }
  }
</style>
