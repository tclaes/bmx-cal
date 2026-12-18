<script lang="ts">
  import { Card, Input, Button, Alert } from '@ui';
  import { authStore } from '@core/stores';
  import { toUserMessage } from '@shared/utils';
  import { bugReportService } from './bug-report.service';

  const MAX_DESCRIPTION_LENGTH = 5000;

  let description = $state('');
  let screenshotFile = $state<File | null>(null);
  let reporterEmail = $state('');
  let loading = $state(false);
  let error = $state('');
  let success = $state(false);

  let user = $derived($authStore.user);

  function handleFileChange(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (file && !file.type.startsWith('image/')) {
      error = 'Only image files are allowed for screenshots.';
      screenshotFile = null;
      input.value = '';
      return;
    }
    screenshotFile = file;
  }

  async function handleSubmit() {
    error = '';

    if (!description.trim()) {
      error = 'Please describe the bug before submitting.';
      return;
    }

    if (description.trim().length > MAX_DESCRIPTION_LENGTH) {
      error = 'Please shorten your description before submitting.';
      return;
    }

    if (!user && !reporterEmail.trim()) {
      error = 'Please provide your email so we can follow up if needed.';
      return;
    }

    loading = true;
    try {
      await bugReportService.submitReport({
        description: description.trim(),
        screenshotFile,
        reporterEmail: user?.email ?? (reporterEmail.trim() || null),
        userId: user?.id ?? null,
      });
      success = true;
    } catch (err) {
      error = toUserMessage(err, 'Failed to submit report. Please try again.');
    } finally {
      loading = false;
    }
  }

  function handleReset() {
    description = '';
    screenshotFile = null;
    reporterEmail = '';
    error = '';
    success = false;
  }
</script>

<div class="page-wrapper">
  <div class="page-container">
    <div class="page-header">
      <h1 class="page-title">Report a Bug</h1>
      <p class="page-subtitle">
        Found something broken? Let us know and we'll get it fixed.
      </p>
    </div>

    <Card padding="lg" shadow="md">
      {#if success}
        <div class="success-state">
          <div class="success-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 class="success-title">Report submitted</h2>
          <p class="success-desc">Thank you for helping improve the app. We'll look into it shortly.</p>
          <Button variant="primary" onclick={handleReset}>Submit another report</Button>
        </div>
      {:else}
        {#if error}
          <Alert type="danger" message={error} />
        {/if}

        <form onsubmit={(e) => { e.preventDefault(); handleSubmit(); }} class="bug-form">
          <div class="field">
            <label class="field-label" for="description">
              Description <span class="required" aria-hidden="true">*</span>
            </label>
            <textarea
              id="description"
              class="textarea"
              rows="5"
              placeholder="Describe what happened, what you expected, and how to reproduce it..."
              bind:value={description}
              disabled={loading}
            ></textarea>
          </div>

          {#if !user}
            <div class="field">
              <Input
                type="email"
                id="reporter-email"
                label="Your email"
                placeholder="you@example.com"
                bind:value={reporterEmail}
                disabled={loading}
              />
              <p class="field-hint">So we can follow up if needed.</p>
            </div>
          {/if}

          <div class="field">
            <label class="field-label" for="screenshot">
              Screenshot <span class="optional">(optional)</span>
            </label>
            <div class="file-input-wrapper">
              <input
                id="screenshot"
                type="file"
                accept="image/*"
                class="file-input"
                onchange={handleFileChange}
                disabled={loading}
              />
              <div class="file-input-display">
                <svg class="upload-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span class="file-input-text">
                  {screenshotFile ? screenshotFile.name : 'Click to upload a screenshot'}
                </span>
              </div>
            </div>
          </div>

          <div class="form-actions">
            <Button type="submit" variant="primary" disabled={loading}>
              {loading ? 'Submitting...' : 'Submit report'}
            </Button>
          </div>
        </form>
      {/if}
    </Card>
  </div>
</div>

<style>
  .page-wrapper {
    background-color: var(--color-bg-secondary);
    min-height: calc(100vh - 120px);
    padding: var(--spacing-2xl) var(--spacing-lg);
  }

  .page-container {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xl);
    margin: 0 auto;
    max-width: 640px;
  }

  .page-header {
    text-align: center;
  }

  .page-title {
    color: var(--color-text-primary);
    font-size: var(--font-size-3xl);
    font-weight: var(--font-weight-bold);
    margin: 0 0 var(--spacing-sm);
  }

  .page-subtitle {
    color: var(--color-text-secondary);
    font-size: var(--font-size-base);
    margin: 0;
  }

  .bug-form {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-lg);
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
  }

  .field-label {
    color: var(--color-text-primary);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
  }

  .required {
    color: var(--color-error);
  }

  .optional {
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-normal);
  }

  .textarea {
    background-color: var(--color-bg-primary);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm, 4px);
    box-sizing: border-box;
    color: var(--color-text-primary);
    font-family: inherit;
    font-size: var(--font-size-sm);
    padding: var(--spacing-sm-plus);
    resize: vertical;
    transition: border-color 0.15s ease;
    width: 100%;
  }

  .textarea:focus {
    border-color: var(--color-primary);
    outline: none;
  }

  .textarea:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  .field-hint {
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
    margin: 0;
  }

  .file-input-wrapper {
    cursor: pointer;
    position: relative;
  }

  .file-input {
    cursor: pointer;
    height: 100%;
    inset: 0;
    opacity: 0;
    position: absolute;
    width: 100%;
    z-index: 1;
  }

  .file-input:disabled {
    cursor: not-allowed;
  }

  .file-input-display {
    align-items: center;
    background-color: var(--color-bg-secondary);
    border: 1px dashed var(--color-border);
    border-radius: var(--radius-sm, 4px);
    color: var(--color-text-secondary);
    display: flex;
    font-size: var(--font-size-sm);
    gap: var(--spacing-sm);
    padding: var(--spacing-sm) var(--spacing-md);
    transition: border-color 0.15s ease, background-color 0.15s ease;
  }

  .file-input-wrapper:hover .file-input-display {
    background-color: var(--color-bg-primary);
    border-color: var(--color-primary);
  }

  .upload-icon {
    color: var(--color-text-muted);
    flex-shrink: 0;
    height: 20px;
    width: 20px;
  }

  .file-input-text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .form-actions {
    border-top: 1px solid var(--color-border);
    display: flex;
    justify-content: flex-end;
    padding-top: var(--spacing-sm);
  }

  .success-state {
    align-items: center;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
    padding: var(--spacing-2xl) var(--spacing-lg);
    text-align: center;
  }

  .success-icon {
    color: var(--color-success);
    height: 56px;
    width: 56px;
  }

  .success-icon svg {
    height: 100%;
    width: 100%;
  }

  .success-title {
    color: var(--color-text-primary);
    font-size: var(--font-size-xl);
    font-weight: var(--font-weight-semibold);
    margin: 0;
  }

  .success-desc {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin: 0;
  }

  @media (max-width: 640px) {
    .page-wrapper {
      padding: var(--spacing-lg) var(--spacing-md);
    }
  }
</style>
