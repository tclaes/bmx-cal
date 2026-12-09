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
      <Button variant="ghost" href={livestreamUrl} external>{$t.calendar.watchLivestream}</Button>
    {/if}
    {#if canSave}
      <Button variant="ghost" pressed={saved} onclick={onsave}>
        {saved ? $t.calendar.saved : $t.calendar.save}
      </Button>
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

</style>
