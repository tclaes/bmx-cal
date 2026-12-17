<script lang="ts">
  import { Card, Input, Button, Alert, Link } from '@ui';
  import { toUserMessage } from '@shared/utils';
  import { AuthService } from '@core/services';
  import { authStore, adoptLocalSelections } from '@core/stores';
  import { navigate } from '../../router';
  import { t } from '../../i18n';

  let email = $state('');
  let password = $state('');
  let error = $state('');
  let loading = $state(false);

  async function handleSubmit() {
    error = '';

    if (!email || !password) {
      error = $t.common.fillAllFields;
      return;
    }

    try {
      loading = true;
      await AuthService.login(email, password);
      const user = await AuthService.getCurrentUser();
      authStore.setUser(user);
      await adoptLocalSelections();
      navigate('/my-events');
    } catch (err) {
      error = toUserMessage(err, 'Login failed');
    } finally {
      loading = false;
    }
  }
</script>

<div class="login-container">
  <Card padding="lg" shadow="lg">
    <div class="login-content">
      <h1 class="login-title">{$t.auth.signInTitle}</h1>
      <p class="login-subtitle">{$t.auth.signInSubtitle}</p>

      {#if error}
        <Alert type="danger" message={error} />
      {/if}

      <form onsubmit={(e) => { e.preventDefault(); handleSubmit(); }} class="login-form">
        <Input
          type="email"
          id="email"
          label={$t.common.email}
          placeholder={$t.common.emailPlaceholder}
          bind:value={email}
          required
        />

        <Input
          type="password"
          id="password"
          label={$t.common.password}
          placeholder={$t.auth.passwordPlaceholder}
          bind:value={password}
          required
        />

        <Button type="submit" variant="primary" size="lg" fullWidth disabled={loading}>
          {loading ? $t.auth.signingIn : $t.auth.signInTitle}
        </Button>
      </form>

      <p class="forgot-hint">
        <Link href="/forgot-password">{$t.auth.forgotPassword}</Link>
      </p>

      <p class="register-hint">
        {$t.auth.noAccount}
        <Link href="/register">{$t.auth.createOne}</Link>
      </p>
    </div>
  </Card>
</div>

<style>
  .login-container {
    align-items: center;
    background-color: var(--color-bg-secondary);
    display: flex;
    justify-content: center;
    min-height: 100vh;
    padding: var(--spacing-md);
  }

  .login-content {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-lg);
    max-width: 400px;
    width: 100%;
  }

  .login-title {
    color: var(--color-text-primary);
    font-size: var(--font-size-3xl);
    font-weight: var(--font-weight-bold);
    margin: 0;
    text-align: center;
  }

  .login-subtitle {
    color: var(--color-text-secondary);
    font-size: var(--font-size-base);
    margin: 0;
    text-align: center;
  }

  .login-form {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
  }

  .forgot-hint {
    font-size: 0.875rem;
    margin: 0;
    text-align: center;
  }

  .register-hint {
    color: var(--color-text-secondary);
    font-size: 0.875rem;
    margin: 0;
    text-align: center;
  }

</style>
