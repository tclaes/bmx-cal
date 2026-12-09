<script lang="ts">
  import { FileUpload, Alert, LoadingSpinner, Select } from '@ui';
  import { getSupportedFileTypes } from './parsers/file-types';
  import { ImportSession } from './import/import-session.svelte';
  import EditStep from './import/EditStep.svelte';
  import ConfirmStep from './import/ConfirmStep.svelte';
  import ImportReviewLists from './import/ImportReviewLists.svelte';
  import type { Team } from '@types';

  interface Props {
    isAdmin?: boolean;
    teams?: Team[];
    fixedTeamId?: string | null;
  }

  let { isAdmin = false, teams = [], fixedTeamId = null }: Props = $props();

  // False once this upload is no longer shown: a parser that fails to load after the user
  // moved to another page must not reload that page. Unmounting is not enough on its own:
  // the router keeps the old page mounted while the next one loads, so the path counts too.
  const pagePath = location.pathname;
  let mounted = true;
  $effect(() => () => {
    mounted = false;
  });
  const isActive = () => mounted && location.pathname === pagePath;

  const session = new ImportSession(() => ({ fixedTeamId, teams }), isActive);

  let showTeamSelector = $derived(isAdmin && !fixedTeamId);
  let teamOptions = $derived([
    { value: '', label: 'Public (no team)' },
    ...teams.map((t) => ({ value: t.id, label: t.name })),
  ]);
</script>

<div class="document-upload">
  <p class="section-description">
    Upload a CSV, Excel, iCalendar, PDF, or image file to bulk import events. Supported formats: CSV, XLSX, XLS, ICS, PDF, JPG, PNG, WebP
  </p>

  {#if showTeamSelector}
    <div class="team-selector">
      <Select
        label="Assign to team"
        bind:value={session.selectedTeamId}
        disabled={session.parsing || session.parsedEvents.length > 0}
        options={teamOptions}
        placeholder="Public (no team)"
      />
    </div>
  {/if}

  {#if session.error}
    <Alert type="danger" message={session.error} />
  {/if}

  {#if session.success}
    <Alert type="success" message={session.success} />
  {/if}

  {#if session.info}
    <Alert type="info" message={session.info} />
  {/if}

  <ImportReviewLists
    skipped={session.skippedDuplicates}
    dismissed={session.dismissedEvents}
    onrestore={(index) => session.restoreEvent(index)}
    disabled={session.importing}
  />

  {#if session.parsing}
    <div class="parsing-container">
      <LoadingSpinner size="lg" />
      <p>Parsing file...</p>
    </div>
  {:else if session.parsedEvents.length === 0}
    <FileUpload
      accept={getSupportedFileTypes()}
      label="Upload Event Calendar"
      onfileselected={(file) => session.selectFile(file)}
      disabled={session.parsing || session.importing}
    />
  {:else if session.step === 'edit'}
    <EditStep {session} />
  {:else}
    <ConfirmStep {session} />
  {/if}
</div>

<style>
  .document-upload {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-lg);
  }

  .section-description {
    font-size: var(--font-size-base);
    color: var(--color-text-secondary);
    margin: 0;
    padding-top: var(--spacing-md);
  }

  .team-selector {
    max-width: 320px;
  }

  .parsing-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--spacing-md);
    padding: var(--spacing-2xl);
  }
</style>
