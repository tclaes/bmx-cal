<script lang="ts">
  interface Props {
    /** Id of the element the link jumps to (without `#`). */
    target?: string;
    label?: string;
  }

  let { target = 'main-content', label = 'Skip to main content' }: Props = $props();
</script>

<a href="#{target}" class="skip-link">{label}</a>

<style>
  .skip-link {
    position: absolute;
    top: -40px;
    left: 0;
    background: var(--color-primary);
    color: var(--color-text-on-accent);
    padding: var(--spacing-sm);
    text-decoration: none;
    z-index: 10000;
    border-radius: 0 0 var(--border-radius-sm) 0;
  }

  .skip-link:focus {
    top: 0;
  }
</style>
