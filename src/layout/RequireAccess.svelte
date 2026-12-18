<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { AccessRule } from '@types';
  import { authStore } from '@core/stores';
  import { isAccessGranted } from '@shared/utils';

  interface Props {
    access: AccessRule;
    /** The page, for a user who matches the rule. */
    children: Snippet;
    /** The sign-in screen, shown at the same address to everyone else. */
    fallback: Snippet;
  }

  let { access, children, fallback }: Props = $props();

  // Sign-in lives in the browser, so this is decided here and not on a server. Nothing shows
  // while the session is being restored, so a signed-in user never sees the sign-in screen flash.
  let granted = $derived(isAccessGranted(access, $authStore.user));
</script>

{#if granted}
  {@render children()}
{:else if !$authStore.loading}
  {@render fallback()}
{/if}
