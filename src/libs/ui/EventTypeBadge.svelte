<script lang="ts">

  interface Props {
    /** Event type name, shown as the badge text. */
    name: string;
    /** The event type's `color_code`. Only used for the dot, never for the text, so any colour stays readable. */
    color?: string | null | undefined;
  }

  let { name, color = undefined }: Props = $props();
</script>

<span class="event-type-badge">
  <span class="dot" style:--type-color={color || null} aria-hidden="true"></span>
  {name}
</span>

<style>
  .event-type-badge {
    display: inline-flex;
    align-items: center;
    gap: var(--spacing-xs);
    padding: var(--spacing-xs) var(--spacing-sm);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-full);
    background-color: transparent;
    color: var(--color-text-primary);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    line-height: 1.2;
    white-space: nowrap;
  }

  .dot {
    /* Neutral fallback for an event type without a colour; the inline style overrides it. */
    --type-color: var(--color-text-secondary);

    flex-shrink: 0;
    inline-size: var(--event-type-dot-size);
    block-size: var(--event-type-dot-size);
    border-radius: var(--border-radius-full);
    background-color: var(--type-color);
  }
</style>
