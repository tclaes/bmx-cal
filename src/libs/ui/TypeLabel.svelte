<script lang="ts">
  import { getTypeStyle, type TypeStyleSource } from '@shared/utils';

  interface Props {
    /** The event type; its color and short code come from the database. */
    eventType?: TypeStyleSource | null | undefined;
    /** Event type name ("European Cup") or code ("EC"), for callers that only have text. */
    type?: string | null | undefined;
    /** sm in filter chips, md (default) in the race row, hero and detail header. */
    size?: 'sm' | 'md';
    /** Tooltip; defaults to the type, null for none (inside a chip that has its own). */
    title?: string | null;
  }

  let { eventType = undefined, type = '', size = 'md', title = undefined }: Props = $props();

  let style = $derived(getTypeStyle(eventType ?? { name: type ?? '' }));
  let key = $derived(style.key);
  let code = $derived(style.code);
  let tooltip = $derived(title === null ? undefined : (title ?? eventType?.name ?? type ?? ''));
</script>

<!--
  A BMX side plate: the outer lip in the label colour, the rim in the stripe colour,
  the face with the code. All three share one outline mask, so the shape scales with the box.
-->
<span
  class="type-label type-{key} size-{size}"
  class:on-dark={style.text === 'dark'}
  style:--type-color={style.color}
  title={tooltip}
>
  <span class="rim">
    <span class="face"><span class="code" class:long={code.length > 2}>{code}</span></span>
  </span>
</span>

<style>
  .type-label {
    /* Flat top, rear edge raked along the seat tube, round lower corners (1×1 box, stretched). */
    --plate-shape: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1' preserveAspectRatio='none'%3E%3Cpath d='M.05 0H.95Q1 0 .99 .09L.87 .86Q.85 1 .74 1H.11Q.03 1 .025 .86L0 .1Q0 0 .05 0Z'/%3E%3C/svg%3E");
    --plate-bg: var(--race-unknown-bg);
    --plate-fg: var(--race-unknown-fg);
    --plate-rim: var(--race-unknown-stripe);

    /* Plate geometry, in em so it scales with the size: outer lip, rim, room for the raked rear edge. */
    --plate-lip: 0.06em;
    --plate-rim-width: 0.2em;
    --plate-rake: 0.18em;

    display: inline-flex;
    flex: none;
    box-sizing: border-box;
    inline-size: 3.7em;
    block-size: 2.2em;
    padding: var(--plate-lip);
    background: var(--plate-bg);
    font-size: 0.875rem;
    mask: var(--plate-shape) center / 100% 100% no-repeat;
  }

  .size-sm { font-size: 0.75rem; }

  .rim,
  .face {
    display: flex;
    flex: 1;
    mask: var(--plate-shape) center / 100% 100% no-repeat;
  }

  .rim {
    padding: var(--plate-rim-width);
    background: var(--plate-rim);
  }

  .face {
    align-items: center;
    justify-content: center;
    padding-inline-end: var(--plate-rake);
    background: var(--plate-bg);
    color: var(--plate-fg);
  }

  .code {
    font-family: var(--font-family-heading);
    font-size: 1.25em;
    font-style: italic;
    font-weight: 800;
    letter-spacing: 0.01em;
    line-height: 1;
    text-transform: uppercase;
  }

  .code.long { font-size: 1.1em; }

  /* An admin-added type: its own colour, readable text, a rim mixed from the two. */
  .type-custom {
    --plate-bg: var(--type-color);
    --plate-fg: var(--type-fg-light);
    --plate-rim: color-mix(in srgb, var(--plate-fg) 45%, var(--type-color));
  }

  .type-custom.on-dark { --plate-fg: var(--type-fg-dark); }

  .type-cv {
    --plate-bg: var(--race-cv-bg);
    --plate-fg: var(--race-cv-fg);
    --plate-rim: var(--race-cv-stripe);
  }

  .type-tc {
    --plate-bg: var(--race-tc-bg);
    --plate-fg: var(--race-tc-fg);
    --plate-rim: var(--race-tc-stripe);
  }

  .type-cw {
    --plate-bg: var(--race-cw-bg);
    --plate-fg: var(--race-cw-fg);
    --plate-rim: var(--race-cw-stripe);
  }

  .type-3nc {
    --plate-bg: var(--race-3nc-bg);
    --plate-fg: var(--race-3nc-fg);
    --plate-rim: var(--race-3nc-stripe);
  }

  .type-ec {
    --plate-bg: var(--race-ec-bg);
    --plate-fg: var(--race-ec-fg);
    --plate-rim: var(--race-ec-stripe);
  }

  .type-wc {
    --plate-bg: var(--race-wc-bg);
    --plate-fg: var(--race-wc-fg);
    --plate-rim: var(--race-wc-stripe);
  }
</style>
