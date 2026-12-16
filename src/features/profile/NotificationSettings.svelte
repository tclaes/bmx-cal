<script lang="ts">
  import { untrack } from 'svelte';
  import { Card, Button } from '@ui';
  import { authStore, featureEnabled } from '@core/stores';
  import { PushService } from '@core/services';
  import { supabase } from '@data';
  import { t } from '../../i18n';

  // Deadline notification settings (web push). Shown only to signed-in users while the
  // `notifications` flag is on. The flag may load after mount, so the push check runs once,
  // as soon as the block is allowed.
  const notificationsFlag = featureEnabled('notifications');

  let pushSupported = $state(false);
  let pushEnabled = $state(false);
  let enablingPush = $state(false);
  let sendingTestPush = $state(false);
  // Outcome of the last test notification, shown under the buttons.
  let testPushResult = $state<{ ok: boolean; message: string } | null>(null);
  let pushChecked = false;

  async function checkPush() {
    try {
      pushSupported = PushService.isSupported();
      pushEnabled = pushSupported && await PushService.isSubscribed();
    } catch (error) {
      console.warn('[push] Could not read the push subscription; showing push as off.', error);
      pushEnabled = false;
    }
  }

  async function handleEnablePush() {
    enablingPush = true;
    try {
      await PushService.subscribe();
      // subscribe() returns without throwing when the user declines the permission prompt,
      // so read back whether this browser is now subscribed.
      pushEnabled = await PushService.isSubscribed();
    } catch (error) {
      // Includes the user declining the permission prompt; the toggle stays off.
      console.warn('[push] Could not turn on push notifications.', error);
      pushEnabled = false;
    } finally {
      enablingPush = false;
    }
  }

  async function handleDisablePush() {
    enablingPush = true;
    try {
      await PushService.unsubscribe();
      pushEnabled = false;
    } finally {
      enablingPush = false;
    }
  }

  // The function answers 200 even when every device failed, so the counts decide what to show.
  function describeTestPush(sent: number, failed: number): { ok: boolean; message: string } {
    if (sent === 0 && failed === 0) return { ok: false, message: $t.profile.notifTestNoDevices };
    const message = $t.profile.notifTestResult
      .replace('{sent}', String(sent))
      .replace('{failed}', String(failed));
    return { ok: failed === 0, message };
  }

  async function handleTestPush() {
    sendingTestPush = true;
    testPushResult = null;
    try {
      const { data, error: invokeError } = await supabase.functions.invoke<{ sent?: number; failed?: number }>(
        'send-push-notifications',
        { body: { test: true } },
      );
      if (invokeError) throw invokeError;
      testPushResult = describeTestPush(data?.sent ?? 0, data?.failed ?? 0);
    } catch (e) {
      console.warn('[push] Test notification failed.', e);
      testPushResult = { ok: false, message: $t.profile.notifTestFailed };
    } finally {
      sendingTestPush = false;
    }
  }

  let showNotifications = $derived($notificationsFlag && !!$authStore.user);
  $effect(() => {
    if (showNotifications && !pushChecked) {
      pushChecked = true;
      untrack(checkPush);
    }
  });
</script>

{#if showNotifications}
  <Card padding="lg" shadow="md">
    <div class="section">
      <h2 class="section-title">{$t.profile.notifTitle}</h2>
      <p class="notif-description">{$t.profile.notifDescription}</p>

      {#if !pushSupported}
        <p class="notif-unsupported">{$t.profile.notifPushUnsupported}</p>
      {:else if !pushEnabled}
        <div class="notif-actions">
          <Button variant="secondary" onclick={handleEnablePush} disabled={enablingPush}>
            {$t.profile.notifEnablePush}
          </Button>
        </div>
      {:else}
        <p class="notif-enabled">{$t.profile.notifPushEnabled}</p>
        <div class="notif-actions">
          <Button variant="secondary" onclick={handleTestPush} disabled={sendingTestPush || enablingPush}>
            {sendingTestPush ? $t.profile.notifTesting : $t.profile.notifTestPush}
          </Button>
          <Button variant="secondary" onclick={handleDisablePush} disabled={enablingPush || sendingTestPush}>
            {$t.profile.notifDisablePush}
          </Button>
        </div>
        {#if testPushResult}
          <p class="notif-test-result" class:failed={!testPushResult.ok} role="status">{testPushResult.message}</p>
        {/if}
      {/if}
    </div>
  </Card>
{/if}

<style>
  /* Same layout as the other profile cards. */
  .section {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
  }

  .section-title {
    font-size: var(--font-size-xl);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
    margin: 0 0 var(--spacing-sm);
  }

  .notif-description,
  .notif-unsupported {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
    margin: 0;
    line-height: var(--line-height-normal);
  }

  .notif-enabled {
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    color: var(--color-success);
    margin: 0;
  }

  .notif-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-sm);
  }

  .notif-test-result {
    font-size: var(--font-size-sm);
    color: var(--color-success);
    margin: 0;
  }

  .notif-test-result.failed {
    color: var(--color-danger);
  }
</style>
