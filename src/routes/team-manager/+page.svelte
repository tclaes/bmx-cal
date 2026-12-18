<script lang="ts">
  import RequireAccess from '@layout/RequireAccess.svelte';
  import TeamManagerDashboard from '@features/team-manager/TeamManagerDashboard.svelte';
  import LoginPage from '@features/auth/LoginPage.svelte';
</script>

<RequireAccess access="teamManager">
  <TeamManagerDashboard />
  {#snippet fallback()}
    <LoginPage />
  {/snippet}
</RequireAccess>
