<script lang="ts">
  import { toUserMessage } from '@shared/utils';
  import { Input, Link } from '@ui';
  import { interpolate, localHref, t } from '../../i18n';

  let name = $state('');
  let email = $state('');
  let clubName = $state('');
  let message = $state('');
  let submitted = $state(false);
  let submitting = $state(false);
  let error = $state('');

  async function handleSubmit(e: Event) {
    e.preventDefault();
    error = '';

    if (!name.trim() || !email.trim() || !message.trim()) {
      error = $t.getInTouch.fillRequired;
      return;
    }

    submitting = true;

    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      const response = await fetch(`${supabaseUrl}/functions/v1/send-contact-email`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, email, clubName, message }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to send message');
      }

      submitted = true;
    } catch (err) {
      error = toUserMessage(err, 'Something went wrong. Please try again.');
    } finally {
      submitting = false;
    }
  }
</script>

<div class="page">
  <div class="container">
    {#if !submitted}
      <div class="header">
        <Link variant="plain" class="back-link" href={$localHref('/about')}>
          &larr; {$t.getInTouch.backToAbout}
        </Link>
        <h1>{$t.getInTouch.title}</h1>
        <p class="lead">
          {$t.getInTouch.lead}
        </p>
      </div>

      <div class="content">
        <div class="info-panel">
          <h2>{$t.getInTouch.whatToExpectTitle}</h2>
          <p>{$t.getInTouch.whatToExpectPara1}</p>
          <p>{$t.getInTouch.whatToExpectPara2}</p>

          <div class="what-included">
            <h3>{$t.getInTouch.teamFeaturesTitle}</h3>
            <ul>
              <li>{$t.getInTouch.feature1}</li>
              <li>{$t.getInTouch.feature2}</li>
              <li>{$t.getInTouch.feature3}</li>
              <li>{$t.getInTouch.feature4}</li>
            </ul>
          </div>
        </div>

        <form class="form" onsubmit={handleSubmit}>
          {#if error}
            <div class="alert-error">{error}</div>
          {/if}

          <Input
            id="name"
            label={$t.getInTouch.nameLabelRequired}
            bind:value={name}
            placeholder={$t.getInTouch.namePlaceholder}
            required
          />

          <Input
            id="email"
            type="email"
            label={$t.getInTouch.emailLabelRequired}
            bind:value={email}
            placeholder={$t.getInTouch.emailPlaceholder}
            required
          />

          <Input
            id="clubName"
            label={$t.getInTouch.clubLabel}
            bind:value={clubName}
            placeholder={$t.getInTouch.clubPlaceholder}
          />

          <div class="field">
            <label for="message" class="required">{$t.getInTouch.messageLabelRequired}</label>
            <textarea
              id="message"
              bind:value={message}
              rows="5"
              placeholder={$t.getInTouch.messagePlaceholder}
              required
            ></textarea>
          </div>

          <button type="submit" class="btn-submit" disabled={submitting}>
            {submitting ? $t.getInTouch.submitting : $t.getInTouch.sendMessage}
          </button>

          <p class="note">
            {$t.getInTouch.replyNote}
          </p>
        </form>
      </div>
    {:else}
      <div class="success">
        <div class="success-icon">&#10003;</div>
        <h2>{$t.getInTouch.successTitle}</h2>
        <p>{interpolate($t.getInTouch.successMessage, { email })}</p>
        <div class="success-actions">
          <Link variant="primary" href={$localHref('/')}>
            {$t.getInTouch.backToCalendar}
          </Link>
          <button class="btn-secondary" onclick={() => { submitted = false; }}>
            {$t.getInTouch.sendAnother}
          </button>
        </div>
      </div>
    {/if}
  </div>
</div>

<style>
  .page {
    min-height: 60vh;
    padding: var(--spacing-2xl) var(--spacing-lg);
  }

  .container {
    margin: 0 auto;
    max-width: 900px;
  }

  .header {
    margin-bottom: var(--spacing-2xl);
  }

  .header :global(.back-link) {
    align-items: center;
    color: var(--color-text-muted);
    cursor: pointer;
    display: inline-flex;
    font-size: var(--font-size-sm);
    margin-bottom: var(--spacing-lg);
    transition: color var(--transition-fast);
  }

  .header :global(.back-link:hover) {
    color: var(--color-text-secondary);
  }

  h1 {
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
    max-width: 600px;
  }

  .content {
    align-items: start;
    display: grid;
    gap: var(--spacing-2xl);
    grid-template-columns: 1fr 1.2fr;
  }

  .info-panel h2 {
    color: var(--color-text-primary);
    font-size: var(--font-size-xl);
    font-weight: var(--font-weight-semibold);
    margin-bottom: var(--spacing-md);
  }

  .info-panel p {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    line-height: var(--line-height-relaxed);
    margin-bottom: var(--spacing-md);
  }

  .what-included {
    background-color: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    margin-top: var(--spacing-lg);
    padding: var(--spacing-lg);
  }

  .what-included h3 {
    color: var(--color-text-primary);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    letter-spacing: 0.05em;
    margin-bottom: var(--spacing-md);
    text-transform: uppercase;
  }

  .what-included ul {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
    list-style: none;
  }

  .what-included li {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    line-height: var(--line-height-normal);
    padding-left: var(--spacing-md);
    position: relative;
  }

  .what-included li::before {
    background-color: var(--color-primary);
    border-radius: 50%;
    content: '';
    height: 6px;
    left: 0;
    position: absolute;
    top: 7px;
    width: 6px;
  }

  .form {
    background-color: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    display: flex;
    flex-direction: column;
    gap: var(--spacing-lg);
    padding: var(--spacing-xl);
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
  }

  label {
    color: var(--color-text-primary);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
  }

  .required::after {
    color: var(--color-danger);
    content: ' *';
    content: ' *' / '';
  }

  textarea {
    background-color: var(--color-bg-primary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
    box-sizing: border-box;
    color: var(--color-text-primary);
    font-family: inherit;
    font-size: var(--font-size-base);
    line-height: var(--line-height-relaxed);
    min-height: 120px;
    padding: var(--spacing-sm) var(--spacing-md);
    resize: vertical;
    transition: border-color var(--transition-base);
    width: 100%;
  }

  /* Same focus look as Input. */
  textarea:focus {
    border-color: var(--color-primary);
    outline: none;
  }

  textarea:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }

  .btn-submit {
    align-self: flex-start;
    background-color: var(--color-primary);
    border-radius: var(--radius-md);
    color: var(--color-text-on-accent);
    cursor: pointer;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    padding: var(--spacing-sm) var(--spacing-lg);
    transition: background-color var(--transition-fast);
  }

  .btn-submit:hover:not(:disabled) {
    background-color: var(--color-primary-hover);
  }

  .btn-submit:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  .note {
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
    line-height: var(--line-height-relaxed);
    margin: 0;
  }

  .alert-error {
    background-color: var(--color-danger-light);
    border: 1px solid var(--color-danger);
    border-radius: var(--radius-md);
    color: var(--color-danger);
    font-size: var(--font-size-sm);
    padding: var(--spacing-sm) var(--spacing-md);
  }

  .success {
    margin: 0 auto;
    max-width: 500px;
    padding: var(--spacing-2xl);
    text-align: center;
  }

  .success-icon {
    align-items: center;
    background-color: var(--color-success);
    border-radius: 50%;
    color: var(--color-text-on-accent);
    display: flex;
    font-size: var(--font-size-2xl);
    height: 56px;
    justify-content: center;
    margin: 0 auto var(--spacing-lg);
    width: 56px;
  }

  .success h2 {
    color: var(--color-text-primary);
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-semibold);
    margin-bottom: var(--spacing-md);
  }

  .success p {
    color: var(--color-text-secondary);
    font-size: var(--font-size-base);
    line-height: var(--line-height-relaxed);
    margin-bottom: var(--spacing-xl);
  }

  .success-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-md);
    justify-content: center;
  }

  .btn-secondary {
    background-color: transparent;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    color: var(--color-text-secondary);
    cursor: pointer;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    padding: var(--spacing-sm) var(--spacing-lg);
    transition: border-color var(--transition-fast), color var(--transition-fast);
  }

  .btn-secondary:hover {
    border-color: var(--color-text-muted);
    color: var(--color-text-primary);
  }

  @media (max-width: 700px) {
    h1 {
      font-size: var(--font-size-3xl);
    }

    .content {
      grid-template-columns: 1fr;
    }

    .form {
      padding: var(--spacing-lg);
    }
  }
</style>
