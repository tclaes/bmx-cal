<script lang="ts">
  import { Card, Input, Button, Alert } from '@ui';
  import { toUserMessage } from '@shared/utils';
  import { authStore, updateStore } from '@core/stores';
  import { AuthService } from '@core/services';
  import { supabase } from '@data';
  import { navigate } from '../../router';
  import { APP_VERSION } from '@config';
  import { t, interpolate } from '../../i18n';
  import NotificationSettings from './NotificationSettings.svelte';

  let currentPassword = $state('');
  let newPassword = $state('');
  let confirmPassword = $state('');
  let passwordError = $state('');
  let passwordSuccess = $state('');
  let passwordLoading = $state(false);

  let deleteConfirmEmail = $state('');
  let deleteError = $state('');
  let deleteLoading = $state(false);
  let showDeleteConfirm = $state(false);

  let updateCheckMessage = $state('');
  let updateCheckSuccess = $state(false);

  let user = $derived($authStore.user);

  async function handleCheckForUpdates() {
    updateCheckMessage = '';
    updateCheckSuccess = false;

    const result = await updateStore.check();
    const messages = {
      error: $t.profile.updateFailed,
      none: $t.profile.latestVersion,
      optional: $t.profile.updateAvailable,
      mandatory: $t.profile.updateAvailable,
    };
    updateCheckMessage = messages[result];
    updateCheckSuccess = result !== 'error';

    setTimeout(() => {
      updateCheckMessage = '';
    }, 5000);
  }

  async function handleChangePassword() {
    passwordError = '';
    passwordSuccess = '';

    if (!currentPassword || !newPassword || !confirmPassword) {
      passwordError = $t.common.fillAllFields;
      return;
    }

    if (newPassword.length < 8) {
      passwordError = $t.profile.newPasswordMinLength;
      return;
    }

    if (newPassword !== confirmPassword) {
      passwordError = $t.profile.newPasswordsDoNotMatch;
      return;
    }

    try {
      passwordLoading = true;
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user?.email || '',
        password: currentPassword,
      });

      if (signInError) {
        passwordError = $t.profile.incorrectPassword;
        return;
      }

      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;

      passwordSuccess = $t.profile.passwordUpdatedSuccess;
      currentPassword = '';
      newPassword = '';
      confirmPassword = '';
    } catch (err) {
      passwordError = toUserMessage(err, $t.profile.failedToUpdate);
    } finally {
      passwordLoading = false;
    }
  }

  async function handleDeleteAccount() {
    deleteError = '';

    if (deleteConfirmEmail !== user?.email) {
      deleteError = $t.profile.emailDoesNotMatch;
      return;
    }

    try {
      deleteLoading = true;
      const { error } = await supabase.functions.invoke('delete-account');
      if (error) throw error;

      await AuthService.logout();
      authStore.logout();
      navigate('/');
    } catch (err) {
      deleteError = toUserMessage(err, $t.profile.failedToDelete);
    } finally {
      deleteLoading = false;
    }
  }
</script>

<div class="profile-container">
  <div class="profile-content">
    <div class="profile-header">
      <h1 class="profile-title">{$t.profile.title}</h1>
      <p class="profile-email">{user?.email}</p>
    </div>

    <NotificationSettings />

    <Card padding="lg" shadow="md">
      <div class="section">
        <h2 class="section-title">{$t.profile.appVersion}</h2>
        <p class="version-info">{interpolate($t.profile.currentVersion, { version: APP_VERSION })}</p>

        {#if updateCheckMessage}
          <Alert type={updateCheckSuccess ? 'success' : 'danger'} message={updateCheckMessage} />
        {/if}

        <div class="actions">
          <Button variant="secondary" onclick={handleCheckForUpdates} disabled={$updateStore.checking}>
            {$updateStore.checking ? $t.common.checking : $t.profile.checkForUpdates}
          </Button>
        </div>
      </div>
    </Card>

    <Card padding="lg" shadow="md">
      <div class="section">
        <h2 class="section-title">{$t.profile.changePassword}</h2>

        {#if passwordError}
          <Alert type="danger" message={passwordError} />
        {/if}
        {#if passwordSuccess}
          <Alert type="success" message={passwordSuccess} />
        {/if}

        <form onsubmit={(e) => { e.preventDefault(); handleChangePassword(); }} class="form">
          <Input
            type="password"
            id="current-password"
            label={$t.profile.currentPassword}
            placeholder={$t.profile.currentPasswordPlaceholder}
            bind:value={currentPassword}
            required
          />
          <Input
            type="password"
            id="new-password"
            label={$t.auth.newPassword}
            placeholder={$t.profile.newPasswordPlaceholder}
            bind:value={newPassword}
            required
          />
          <Input
            type="password"
            id="confirm-password"
            label={$t.profile.repeatNewPassword}
            placeholder={$t.auth.confirmNewPasswordPlaceholder}
            bind:value={confirmPassword}
            required
          />
          <Button type="submit" variant="primary" disabled={passwordLoading}>
            {passwordLoading ? $t.common.updating : $t.common.updatePassword}
          </Button>
        </form>
      </div>
    </Card>

    <Card padding="lg" shadow="md">
      <div class="section">
        <h2 class="section-title section-title--danger">{$t.profile.deleteAccount}</h2>
        <p class="delete-warning">
          {$t.profile.deleteWarning}
        </p>

        {#if !showDeleteConfirm}
          <div class="actions">
            <Button variant="danger" onclick={() => (showDeleteConfirm = true)}>
              {$t.profile.deleteMyAccount}
            </Button>
          </div>
        {:else}
          {#if deleteError}
            <Alert type="danger" message={deleteError} />
          {/if}
          <form onsubmit={(e) => { e.preventDefault(); handleDeleteAccount(); }} class="form">
            <Input
              type="email"
              id="delete-confirm-email"
              label={$t.profile.typeEmailToConfirm}
              placeholder={user?.email}
              bind:value={deleteConfirmEmail}
              required
            />
            <div class="delete-actions">
              <Button variant="ghost" onclick={() => { showDeleteConfirm = false; deleteConfirmEmail = ''; deleteError = ''; }}>
                {$t.common.cancel}
              </Button>
              <Button type="submit" variant="danger" disabled={deleteLoading}>
                {deleteLoading ? $t.profile.deleting : $t.profile.permanentlyDelete}
              </Button>
            </div>
          </form>
        {/if}
      </div>
    </Card>
  </div>
</div>

<style>
  .profile-container {
    min-height: 100vh;
    background-color: var(--color-bg-secondary);
    padding: var(--spacing-2xl) var(--spacing-md);
  }

  .profile-content {
    max-width: 560px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xl);
  }

  .profile-header {
    text-align: center;
  }

  .profile-title {
    font-size: var(--font-size-3xl);
    font-weight: var(--font-weight-bold);
    color: var(--color-text-primary);
    margin: 0 0 var(--spacing-xs);
  }

  .profile-email {
    font-size: var(--font-size-base);
    color: var(--color-text-secondary);
    margin: 0;
  }

  /* Spaces each card's title, text, alerts and actions so an alert never touches what follows it. */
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

  .section-title--danger {
    color: var(--color-danger);
  }

  .form {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
  }

  .delete-warning {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
    margin: 0 0 var(--spacing-sm);
    line-height: var(--line-height-normal);
  }

  .actions,
  .delete-actions {
    display: flex;
    gap: var(--spacing-sm);
    flex-wrap: wrap;
  }

  .version-info {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
    margin: 0 0 var(--spacing-sm);
  }

</style>
