<script lang="ts">
  import { tick } from 'svelte';
  import { Alert, Button, Details, Input } from '@ui';
  import { calendarFeedService } from '@core/services';
  import { t, locale } from '../../i18n';

  // The signed-in user's private feed (issue 185). The parent shows this only to signed-in users
  // while the personal_calendar_feed flag is on.

  let token = $state('');
  let loadFailed = $state(false);
  let resetting = $state(false);
  let dialog = $state<HTMLDialogElement>();
  // Only the latest request may set the token: a slow load must not bring back a link a reset replaced.
  let latestRequest = 0;

  const COPY = { idle: 'idle', copied: 'copied', failed: 'failed' } as const;
  let copyState = $state<(typeof COPY)[keyof typeof COPY]>(COPY.idle);
  // Reset result, shown in the same status region as the copy result.
  let resetMessage = $state('');

  let feedUrl = $derived(token ? calendarFeedService.feedUrl(token) : '');
  let webcalUrl = $derived(feedUrl.replace('https:', 'webcal:'));
  let googleUrl = $derived(`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcalUrl)}`);

  // Each open fetches the link (created on first use) and stores the current app language,
  // which the feed uses for its own text.
  async function load(open: boolean) {
    if (!open) return;
    const request = ++latestRequest;
    loadFailed = false;
    try {
      const loaded = await calendarFeedService.getToken($locale);
      if (request === latestRequest) token = loaded;
    } catch (error) {
      console.warn('[my-calendar-feed] Could not load the calendar link.', error);
      if (request === latestRequest) loadFailed = true;
    }
  }

  async function clearStatus() {
    // Back to empty first, so a repeated message changes the status text and is announced again.
    copyState = COPY.idle;
    resetMessage = '';
    await tick();
  }

  async function copyLink() {
    await clearStatus();
    try {
      await navigator.clipboard.writeText(feedUrl);
      copyState = COPY.copied;
    } catch (error) {
      // No clipboard access: show the link, so it can be selected by hand.
      console.warn('[my-calendar-feed] Could not copy the calendar link.', error);
      copyState = COPY.failed;
    }
  }

  async function onDialogClose() {
    if (!dialog) return;
    const choice = dialog.returnValue;
    // Escape sets no value and browsers differ on clearing the last one.
    dialog.returnValue = '';
    if (choice !== 'reset') return;

    await clearStatus();
    resetting = true;
    latestRequest++;
    try {
      token = await calendarFeedService.resetToken($locale);
      resetMessage = $t.mySubscribe.resetDone;
    } catch (error) {
      console.warn('[my-calendar-feed] Could not reset the calendar link.', error);
      resetMessage = $t.mySubscribe.resetFailed;
    } finally {
      resetting = false;
    }
  }
</script>

<Details variant="centered" ontoggle={load}>
  {#snippet summary()}
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path d="M2 6h12M5 1.5v3M11 1.5v3M3 3h10a1 1 0 011 1v9a1 1 0 01-1 1H3a1 1 0 01-1-1V4a1 1 0 011-1zM8 8v4M6 10h4" />
    </svg>
    {$t.mySubscribe.title}
  {/snippet}

  <div class="panel">
    <p>{$t.mySubscribe.intro}</p>
    {#if loadFailed}
      <Alert type="danger" message={$t.mySubscribe.loadFailed} />
    {/if}
    {#if token}
      <p class="personal">{$t.mySubscribe.personal}</p>
      <Button variant="ghost" href={googleUrl} external fullWidth>{$t.subscribe.google}</Button>
      <!-- external: the router would otherwise take this same-host link as a page of the app. -->
      <Button variant="ghost" href={webcalUrl} external fullWidth>{$t.subscribe.apple}</Button>
      <Button variant="ghost" fullWidth onclick={copyLink}>{$t.subscribe.copy}</Button>
      <Button variant="ghost" fullWidth disabled={resetting} onclick={() => dialog?.showModal()}>
        {$t.mySubscribe.reset}
      </Button>
    {/if}

    <p role="status" class="status">
      {#if copyState === COPY.copied}{$t.subscribe.copied}{/if}
      {#if copyState === COPY.failed}{$t.subscribe.copyFailed}{/if}
      {resetMessage}
    </p>
    {#if copyState === COPY.failed}
      <Input label={$t.subscribe.linkLabel} value={feedUrl} readonly />
    {/if}

    {#if token}
      <p>{$t.subscribe.howTo}</p>
      <p>{$t.subscribe.delay}</p>
    {/if}
  </div>
</Details>

<!-- A native modal: the browser makes the page inert, keeps focus inside, closes on Escape
     and returns focus to the reset button. -->
<dialog bind:this={dialog} aria-labelledby="reset-feed-title" aria-describedby="reset-feed-body" onclose={onDialogClose}>
  <form method="dialog" class="confirm">
    <h1 id="reset-feed-title">{$t.mySubscribe.resetTitle}</h1>
    <p id="reset-feed-body">{$t.mySubscribe.resetBody}</p>
    <div class="actions">
      <!-- The safe choice gets focus first. -->
      <!-- svelte-ignore a11y_autofocus -->
      <button value="cancel" class="keep" autofocus>{$t.mySubscribe.resetCancel}</button>
      <button value="reset" class="danger">{$t.mySubscribe.resetConfirm}</button>
    </div>
  </form>
</dialog>

<style>
  .panel {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
  }

  p {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin: 0;
  }

  .personal {
    color: var(--color-text-primary);
  }

  /* The status region stays in the page so screen readers announce it; empty, it takes no room. */
  .status:empty {
    position: absolute;
  }

  dialog {
    background-color: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-lg);
    box-shadow: var(--shadow-xl);
    color: var(--color-text-primary);

    /* The global reset clears the browser's centring margin. */
    margin: auto;
    max-width: min(420px, calc(100% - 2 * var(--spacing-md)));
    padding: var(--spacing-lg);
  }

  /* Scrolling over the dialog or its backdrop must not scroll the page behind it. */
  dialog:modal {
    overscroll-behavior: contain;
  }

  dialog::backdrop {
    background-color: color-mix(in srgb, var(--color-bg-primary) 70%, transparent);
    overflow: hidden;
    overscroll-behavior: contain;
  }

  .confirm {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
  }

  h1 {
    font-size: var(--font-size-xl);
    font-weight: var(--font-weight-bold);
    margin: 0;
  }

  .confirm p {
    font-size: var(--font-size-base);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-sm);
    justify-content: flex-end;
  }

  .actions button {
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
    cursor: pointer;
    font-family: var(--font-family-heading);
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-semibold);
    min-height: var(--touch-target-min);
    padding: var(--spacing-sm) var(--spacing-md);
  }

  .keep {
    background-color: transparent;
    color: var(--color-text-primary);
  }

  .danger {
    background-color: var(--color-danger);
    border-color: var(--color-danger);
    color: var(--color-text-on-accent);
  }
</style>
