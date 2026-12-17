<script lang="ts">
  interface Props {
    /** Whether the menu this button controls is open. Bindable. */
    open?: boolean;
    /** Id of the menu element this button toggles. */
    controls: string;
    /** Accessible name; the caller passes the translated text. */
    label: string;
    ontoggle?: (open: boolean) => void;
  }

  let { open = $bindable(false), controls, label, ontoggle }: Props = $props();

  function toggle() {
    open = !open;
    ontoggle?.(open);
  }
</script>

<button
  type="button"
  class="menu-button"
  aria-label={label}
  aria-expanded={open}
  aria-controls={controls}
  onclick={toggle}
>
  <span class="bar" class:open></span>
  <span class="bar" class:open></span>
  <span class="bar" class:open></span>
</button>

<style>
  .menu-button {
    border-radius: var(--border-radius-md);
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
    height: var(--touch-target-min);
    justify-content: center;
    padding: var(--spacing-sm);
    transition: background-color var(--transition-base);
    width: var(--touch-target-min);
  }

  .menu-button:hover {
    background-color: var(--color-bg-secondary);
  }

  .bar {
    background-color: var(--color-text-primary);
    border-radius: 2px;
    display: block;
    height: 2px;
    transform-origin: center;
    transition: transform 0.2s ease, opacity 0.2s ease;
    width: 100%;
  }

  .bar:nth-child(1).open {
    transform: translateY(7px) rotate(45deg);
  }

  .bar:nth-child(2).open {
    opacity: 0;
    transform: scaleX(0);
  }

  .bar:nth-child(3).open {
    transform: translateY(-7px) rotate(-45deg);
  }

  @media (prefers-reduced-motion: reduce) {
    .menu-button,
    .bar {
      transition: none;
    }
  }
</style>
