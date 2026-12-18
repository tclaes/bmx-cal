<script lang="ts">
  import RequireAccess from '@layout/RequireAccess.svelte';
  import AdminDashboard from '@features/admin/AdminDashboard.svelte';
  import AdminLogin from '@features/admin/Login.svelte';
</script>

<RequireAccess access="admin">
  <AdminDashboard />
  {#snippet fallback()}
    <AdminLogin />
  {/snippet}
</RequireAccess>
