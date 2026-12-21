<script lang="ts">
  import { Skeleton } from '@ui';
  import { t } from '../../i18n';
</script>

<!-- The text that follows when there are none, unreadable: it wraps the same way, so nothing below
     moves when the list arrives empty. -->
<p class="saved-calendars" aria-busy="true">
  <Skeleton shape="text" text={$t.myEvents.savedCalendars.empty} />
</p>

<style>
  .saved-calendars {
    font-size: var(--font-size-sm);
    margin: 0;
  }
</style>
