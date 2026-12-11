<script lang="ts">
  import { getTypeStyle, type TypeStyleSource } from '@shared/utils';

  interface Props {
    /** The event type; its color and short code come from the database. */
    eventType?: TypeStyleSource | null | undefined;
    /** Event type name ("European Cup") or code ("EC"), for callers that only have text. */
    type?: string | null | undefined;
  }

  let { eventType = undefined, type = '' }: Props = $props();

  let style = $derived(getTypeStyle(eventType ?? { name: type ?? '' }));
  let key = $derived(style.key);
  let code = $derived(style.code);
  let title = $derived(eventType?.name ?? type ?? '');
</script>

<span
  class="type-label type-{key}"
  class:on-dark={style.text === 'dark'}
  style:--type-color={style.color}
  {title}
>
  <span class="code">{code}</span>
  <span class="stripe" aria-hidden="true"></span>
</span>

<style>
  .type-label {
    display: inline-flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: var(--border-radius-sm);
    font-family: var(--font-family-heading);
    font-size: var(--font-size-sm);
    font-style: italic;
    font-weight: var(--font-weight-bold);
    letter-spacing: 0.06em;
    line-height: var(--line-height-normal);
    text-align: center;
    text-transform: uppercase;
    background-color: var(--race-unknown-bg);
    color: var(--race-unknown-fg);
  }

  .code {
    padding: var(--spacing-xxs) var(--spacing-sm);
  }

  .stripe {
    block-size: 3px;
    background: var(--race-unknown-stripe);
  }

  .type-custom {
    background-color: var(--type-color);
    color: var(--type-fg-light);
  }
  .type-custom.on-dark { color: var(--type-fg-dark); }
  .type-custom .stripe { background: color-mix(in srgb, currentcolor 45%, var(--type-color)); }

  .type-cv {
    background-color: var(--race-cv-bg);
    color: var(--race-cv-fg);
  }
  .type-cv .stripe { background: var(--race-cv-stripe); }

  .type-tc {
    background-color: var(--race-tc-bg);
    color: var(--race-tc-fg);
  }
  .type-tc .stripe { background: var(--race-tc-stripe); }

  .type-cw {
    background-color: var(--race-cw-bg);
    color: var(--race-cw-fg);
  }
  .type-cw .stripe { background: var(--race-cw-stripe); }

  .type-3nc {
    background-color: var(--race-3nc-bg);
    color: var(--race-3nc-fg);
  }
  .type-3nc .stripe { background: var(--race-3nc-stripe); }

  .type-ec {
    background-color: var(--race-ec-bg);
    color: var(--race-ec-fg);
  }
  .type-ec .stripe { background: var(--race-ec-stripe); }

  .type-wc {
    background-color: var(--race-wc-bg);
    color: var(--race-wc-fg);
  }
  .type-wc .stripe { background: var(--race-wc-stripe); }
</style>
