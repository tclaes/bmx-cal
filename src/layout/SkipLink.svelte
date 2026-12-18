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
    background: var(--color-primary);
    border-radius: 0 0 var(--border-radius-sm) 0;
    color: var(--color-text-on-accent);
    left: 0;
    padding: var(--spacing-sm);
    position: absolute;
    text-decoration: none;
    top: -40px;
    z-index: 10000;
  }

  .skip-link:focus {
    top: 0;
  }
</style>
