<script lang="ts">
  import { Button } from '@ui';
  import { t } from '../../i18n';

  interface Props {
    /** Shown while the race is ongoing and has a livestream, otherwise null. */
    livestreamUrl: string | null;
    /** Signed in: the save control is shown. */
    canSave: boolean;
    saved: boolean;
    canEdit: boolean;
    onsave: () => void;
    onedit: () => void;
  }

  let { livestreamUrl, canSave, saved, canEdit, onsave, onedit }: Props = $props();
</script>

{#if canSave || livestreamUrl}
  <div class="actions">
    {#if livestreamUrl}
      <a class="secondary" href={livestreamUrl} target="_blank" rel="noopener noreferrer">{$t.calendar.watchLivestream}</a>
    {/if}
    {#if canSave}
      <button type="button" class="secondary" aria-pressed={saved} onclick={onsave}>
        {saved ? $t.calendar.saved : $t.calendar.save}
      </button>
    {/if}
    {#if canEdit}
      <Button variant="secondary" onclick={onedit}>{$t.calendar.editEvent}</Button>
    {/if}
  </div>
{/if}

<style>
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-sm);
  }

  .secondary {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-block-size: var(--touch-target-min);
    padding-inline: var(--spacing-md);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
    color: var(--color-text-primary);
    font-weight: var(--font-weight-semibold);
    text-decoration: none;
    cursor: pointer;
  }

  .secondary[aria-pressed='true'] {
    color: var(--color-accent);
    border-color: var(--color-accent);
  }
  .secondary:hover { border-color: var(--color-primary); }
</style>
