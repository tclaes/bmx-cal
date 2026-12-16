<script lang="ts">
  import { RaceRow } from '@ui';
  import { getRaceView, isPlainLeftClick, cityName } from '@shared/utils';
  import type { EventWithDetails } from '@types';
  import { t } from '../../i18n';

  interface Props {
    /** One calendar race as a timeline row; shared by the upcoming and previous-races lists. */
    event: EventWithDetails;
    saved: boolean;
    headingLevel?: 3 | 4;
    /** Show the save star; only signed-in users can save races. */
    canSave?: boolean;
    onsave?: () => void;
    /** A plain left click on the title; receives the detail page href. */
    onnavigate?: (href: string) => void;
  }

  let {
    event,
    saved,
    headingLevel = 3,
    canSave = false,
    onsave,
    onnavigate
  }: Props = $props();

  let view = $derived(getRaceView(event, $t, $cityName));

  function handleClick(e: MouseEvent) {
    if (!isPlainLeftClick(e)) return;
    e.preventDefault();
    onnavigate?.(view.href);
  }
</script>

<RaceRow
  {event}
  {view}
  {saved}
  {headingLevel}
  saveLabel={canSave ? (saved ? $t.calendar.saved : $t.calendar.save) : ''}
  registerLabel={$t.calendar.registerAction}
  livestreamLabel={$t.calendar.livestream}
  onclick={handleClick}
  {onsave}
/>
