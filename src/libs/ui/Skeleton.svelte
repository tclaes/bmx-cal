<script lang="ts">
  /**
   * A grey placeholder in the size of content that is still loading. Hidden from assistive
   * technology: the loading region announces itself once with `LoadingStatus` and `aria-busy`.
   */
  interface Props {
    /**
     * `line`: one line of text in the surrounding font; `text`: the given `text`, unreadable, so it
     * wraps over as many lines as the real text will; `block`: a box; `circle`: a round box.
     */
    shape?: 'line' | 'text' | 'block' | 'circle';
    /** For `text` only: the text the placeholder stands for (it is not shown or read out). */
    text?: string;
    /** Any CSS length, e.g. `60%` or `3.5rem`. */
    width?: string;
    /** Any CSS length; for `block` only (a line takes the line height, a circle its width). */
    height?: string;
  }

  let { shape = 'line', text, width, height }: Props = $props();
</script>

<span
  class="skeleton {shape}"
  aria-hidden="true"
  style:block-size={shape === 'block' ? height : undefined}
  style:inline-size={width}
>{#if shape === 'text'}<span class="hidden-text">{text}</span>{/if}</span>

<style>
  .skeleton {
    /* Derived from the text colour, so the shape is a little lighter than whatever surface it is on. */
    --skeleton-tone: color-mix(in oklab, currentcolor 14%, transparent);

    background-color: var(--skeleton-tone);
    display: block;
  }

  /* One line box tall, so a line takes the same height as the text it stands for; the bar is
     about the height of the letters, centred in the line. */
  .line {
    /* Fallback for browsers without the lh unit. */
    block-size: 1.2em;
    block-size: 1lh;
    clip-path: inset(calc((1lh - 1cap * 1.3) / 2) 0 round var(--border-radius-sm));
  }

  /* Inline, so every line of the hidden text gets its own bar. Only the inner text is transparent:
     the fill is mixed from this element's own text colour. */
  .text {
    border-radius: var(--border-radius-sm);
    box-decoration-break: clone;
    display: inline;
  }

  .hidden-text {
    color: transparent;
  }

  .block {
    border-radius: var(--border-radius-md);
  }

  .circle {
    aspect-ratio: 1;
    border-radius: var(--border-radius-full);
  }

  @media (prefers-reduced-motion: no-preference) {
    .skeleton {
      animation: skeleton-pulse 1.6s ease-in-out infinite;
    }
  }

  @keyframes skeleton-pulse {
    50% {
      opacity: 0.5;
    }
  }

  /* Forced colours would drop the fill: keep it, in the system's grey text colour. */
  @media (forced-colors: active) {
    .skeleton {
      --skeleton-tone: GrayText;

      forced-color-adjust: none;
    }
  }
</style>
