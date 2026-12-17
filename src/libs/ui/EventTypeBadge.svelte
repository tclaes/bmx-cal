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
    align-items: center;
    background-color: transparent;
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-full);
    color: var(--color-text-primary);
    display: inline-flex;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    gap: var(--spacing-xs);
    line-height: 1.2;
    padding: var(--spacing-xs) var(--spacing-sm);
    white-space: nowrap;
  }

  .dot {
    /* Neutral fallback for an event type without a colour; the inline style overrides it. */
    --type-color: var(--color-text-secondary);

    background-color: var(--type-color);
    block-size: var(--event-type-dot-size);
    border-radius: var(--border-radius-full);
    flex-shrink: 0;
    inline-size: var(--event-type-dot-size);
  }
</style>
