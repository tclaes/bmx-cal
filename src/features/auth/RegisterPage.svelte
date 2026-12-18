<script lang="ts">
  import { Card, Input, Button, Alert, Link } from '@ui';
  import { toUserMessage, trackSignUp } from '@shared/utils';
  import { AuthService } from '@core/services';
  import { authStore, adoptLocalSelections } from '@core/stores';
  import { supabase } from '@data';
  import { navigate } from '../../router';
  import { t } from '../../i18n';

  let email = $state('');
  let password = $state('');
  let confirmPassword = $state('');
  let error = $state('');
  let loading = $state(false);

  async function handleSubmit() {
    error = '';

    if (!email || !password || !confirmPassword) {
      error = $t.common.fillAllFields;
      return;
    }

    if (password !== confirmPassword) {
      error = $t.common.passwordsDoNotMatch;
      return;
    }

    if (password.length < 8) {
      error = $t.common.passwordMinLength;
      return;
    }

    try {
      loading = true;
      const { error: signUpError } = await supabase.auth.signUp({ email, password });
      if (signUpError) throw signUpError;
      trackSignUp('email');
      await AuthService.login(email, password);
      const user = await AuthService.getCurrentUser();
      authStore.setUser(user);
      await adoptLocalSelections();
      navigate('/my-events');
    } catch (err) {
      error = toUserMessage(err, $t.auth.registrationFailed);
    } finally {
      loading = false;
    }
  }
</script>

<div class="register-container">
  <Card padding="lg" shadow="lg">
    <div class="register-content">
      <div class="beta-badge">Beta</div>
      <h1 class="register-title">{$t.auth.createAccountTitle}</h1>
      <p class="register-subtitle">{$t.auth.createAccountSubtitle}</p>

      {#if error}
        <Alert type="danger" message={error} />
      {/if}

      <form onsubmit={(e) => { e.preventDefault(); handleSubmit(); }} class="register-form">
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
          placeholder={$t.auth.newPasswordPlaceholder}
          bind:value={password}
          required
        />

        <Input
          type="password"
          id="confirm-password"
          label={$t.common.confirmPassword}
          placeholder={$t.auth.confirmPasswordPlaceholder}
          bind:value={confirmPassword}
          required
        />

        <Button type="submit" variant="primary" size="lg" fullWidth disabled={loading}>
          {loading ? $t.auth.creatingAccount : $t.auth.createAccount}
        </Button>
      </form>

      <p class="login-hint">
        {$t.auth.alreadyHaveAccount}
        <Link href="/admin/login">{$t.auth.signInTitle}</Link>
      </p>
    </div>
  </Card>
</div>

<style>
  .register-container {
    align-items: center;
    background-color: var(--color-bg-secondary);
    display: flex;
    justify-content: center;
    min-height: 100vh;
    padding: var(--spacing-md);
  }

  .register-content {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-lg);
    max-width: 400px;
    width: 100%;
  }

  .beta-badge {
    align-self: flex-start;
    background: var(--color-warning-light);
    border: 1px solid var(--color-warning);
    border-radius: 20px;
    color: var(--color-warning);
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    padding: var(--spacing-xs) var(--spacing-sm);
    text-transform: uppercase;
  }

  .register-title {
    color: var(--color-text-primary);
    font-size: var(--font-size-3xl);
    font-weight: var(--font-weight-bold);
    margin: 0;
    text-align: center;
  }

  .register-subtitle {
    color: var(--color-text-secondary);
    font-size: var(--font-size-base);
    margin: 0;
    text-align: center;
  }

  .register-form {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
  }

  .login-hint {
    color: var(--color-text-secondary);
    font-size: 0.875rem;
    margin: 0;
    text-align: center;
  }

</style>
