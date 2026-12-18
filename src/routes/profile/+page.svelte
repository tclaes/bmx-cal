<script lang="ts">
  import RequireAccess from '@layout/RequireAccess.svelte';
  import ProfilePage from '@features/profile/ProfilePage.svelte';
  import LoginPage from '@features/auth/LoginPage.svelte';
</script>

<RequireAccess access="authenticated">
  <ProfilePage />
  {#snippet fallback()}
    <LoginPage />
  {/snippet}
</RequireAccess>
