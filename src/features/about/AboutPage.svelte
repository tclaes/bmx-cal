<script lang="ts">
  import { Link } from '@ui';
  import { t } from '../../i18n';
</script>

<div class="about-page">
  <div class="container">
    <section class="hero">
      <h1>{$t.about.title}</h1>
      <p class="lead">
        {$t.about.lead}
      </p>
    </section>

    <section class="section">
      <h2>{$t.about.whatIsTitle}</h2>
      <p>{$t.about.whatIsPara1}</p>
      <p>{$t.about.whatIsPara2}</p>
    </section>

    <section class="section section--highlight">
      <div class="highlight-content">
        <div class="highlight-text">
          <h2>{$t.about.builtForTeamsTitle}</h2>
          <p>{$t.about.builtForTeamsPara1}</p>
          <p>{$t.about.builtForTeamsPara2}</p>
          <div class="cta-row">
            <Link variant="primary" href="/get-in-touch">
              {$t.about.getInTouchCta}
            </Link>
          </div>
        </div>
        <div class="highlight-visual">
          <div class="feature-list">
            <div class="feature-item">
              <span class="feature-icon">&#9711;</span>
              <div>
                <strong>{$t.about.teamEventManagement}</strong>
                <span>{$t.about.teamEventManagementDesc}</span>
              </div>
            </div>
            <div class="feature-item">
              <span class="feature-icon">&#9711;</span>
              <div>
                <strong>{$t.about.memberCoordination}</strong>
                <span>{$t.about.memberCoordinationDesc}</span>
              </div>
            </div>
            <div class="feature-item">
              <span class="feature-icon">&#9711;</span>
              <div>
                <strong>{$t.about.dedicatedDashboard}</strong>
                <span>{$t.about.dedicatedDashboardDesc}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <h2>{$t.about.questionsTitle}</h2>
      <p>{$t.about.questionsPara}</p>
      <div class="cta-row">
        <Link variant="primary" href="/get-in-touch">
          {$t.about.contactUs}
        </Link>
        <Link variant="secondary" href="/report-bug">
          {$t.about.reportBug}
        </Link>
      </div>
    </section>
  </div>
</div>

<style>
  .about-page {
    padding: var(--spacing-2xl) var(--spacing-lg);
    min-height: 60vh;
  }

  .container {
    max-width: 860px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-2xl);
  }

  .hero {
    text-align: center;
    padding-bottom: var(--spacing-lg);
    border-bottom: 1px solid var(--color-border);
  }

  .hero h1 {
    font-size: var(--font-size-4xl);
    font-weight: var(--font-weight-bold);
    color: var(--color-text-primary);
    margin-bottom: var(--spacing-md);
    line-height: var(--line-height-tight);
  }

  .lead {
    font-size: var(--font-size-lg);
    color: var(--color-text-secondary);
    line-height: var(--line-height-relaxed);
    max-width: 640px;
    margin: 0 auto;
  }

  .section h2 {
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
    margin-bottom: var(--spacing-md);
    line-height: var(--line-height-tight);
  }

  .section p {
    font-size: var(--font-size-base);
    color: var(--color-text-secondary);
    line-height: var(--line-height-relaxed);
    margin-bottom: var(--spacing-md);
  }

  .section p:last-child {
    margin-bottom: 0;
  }

  .section--highlight {
    background-color: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    padding: var(--spacing-xl);
  }

  .highlight-content {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--spacing-xl);
    align-items: start;
  }

  .highlight-text p {
    margin-bottom: var(--spacing-md);
  }

  .feature-list {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
  }

  .feature-item {
    display: flex;
    gap: var(--spacing-md);
    align-items: flex-start;
  }

  .feature-icon {
    font-size: var(--font-size-xl);
    color: var(--color-primary);
    flex-shrink: 0;
    margin-top: var(--spacing-xxs);
  }

  .feature-item div {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xxs);
  }

  .feature-item strong {
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
  }

  .feature-item span {
    font-size: var(--font-size-sm);
    color: var(--color-text-muted);
    line-height: var(--line-height-normal);
  }

  .cta-row {
    display: flex;
    gap: var(--spacing-md);
    flex-wrap: wrap;
    margin-top: var(--spacing-lg);
  }

  @media (max-width: 640px) {
    .hero h1 {
      font-size: var(--font-size-3xl);
    }

    .highlight-content {
      grid-template-columns: 1fr;
    }

    .section--highlight {
      padding: var(--spacing-lg);
    }

    .cta-row {
      flex-direction: column;
    }
  }
</style>
