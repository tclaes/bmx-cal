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

    <section class="section highlight">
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
    min-height: 60vh;
    padding: var(--spacing-2xl) var(--spacing-lg);
  }

  .container {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-2xl);
    margin: 0 auto;
    max-width: 860px;
  }

  .hero {
    border-bottom: 1px solid var(--color-border);
    padding-bottom: var(--spacing-lg);
    text-align: center;
  }

  .hero h1 {
    color: var(--color-text-primary);
    font-size: var(--font-size-4xl);
    font-weight: var(--font-weight-bold);
    line-height: var(--line-height-tight);
    margin-bottom: var(--spacing-md);
  }

  .lead {
    color: var(--color-text-secondary);
    font-size: var(--font-size-lg);
    line-height: var(--line-height-relaxed);
    margin: 0 auto;
    max-width: 640px;
  }

  .section h2 {
    color: var(--color-text-primary);
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-semibold);
    line-height: var(--line-height-tight);
    margin-bottom: var(--spacing-md);
  }

  .section p {
    color: var(--color-text-secondary);
    font-size: var(--font-size-base);
    line-height: var(--line-height-relaxed);
    margin-bottom: var(--spacing-md);
  }

  .section p:last-child {
    margin-bottom: 0;
  }

  .highlight {
    background-color: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    padding: var(--spacing-xl);
  }

  .highlight-content {
    align-items: start;
    display: grid;
    gap: var(--spacing-xl);
    grid-template-columns: 1fr 1fr;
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
    align-items: flex-start;
    display: flex;
    gap: var(--spacing-md);
  }

  .feature-icon {
    color: var(--color-primary);
    flex-shrink: 0;
    font-size: var(--font-size-xl);
    margin-top: var(--spacing-xxs);
  }

  .feature-item div {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xxs);
  }

  .feature-item strong {
    color: var(--color-text-primary);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
  }

  .feature-item span {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
    line-height: var(--line-height-normal);
  }

  .cta-row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-md);
    margin-top: var(--spacing-lg);
  }

  @media (max-width: 640px) {
    .hero h1 {
      font-size: var(--font-size-3xl);
    }

    .highlight-content {
      grid-template-columns: 1fr;
    }

    .highlight {
      padding: var(--spacing-lg);
    }

    .cta-row {
      flex-direction: column;
    }
  }
</style>
