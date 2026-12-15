# Design

## Shape

The plate outline is one SVG path in a 1×1 box (`preserveAspectRatio="none"`), used as a CSS `mask` at `100% 100%`. Three nested boxes use the same mask: the outer lip in the label colour, the rim in the stripe colour, and the face in the label colour. Each box is inset by padding, so the outline scales with the box and the rim keeps the same shape at every size. A mask keeps this pure CSS: no inline SVG `<defs>` with ids that would repeat once per label.

Proportions: 3.7em wide, 2.2em high, lip 0.06em, rim 0.2em. The code is 1.25em (1.1em for three letters) Barlow Condensed 800 italic, nudged left of centre to sit inside the raked rear edge.

## Sizes

`size` sets the label's `font-size`; everything else is in em:

| size | font-size | plate | used in |
|---|---|---|---|
| `sm` | 0.75rem | about 44×26px | filter chips |
| `md` | 0.875rem | about 52×31px | race row, hero, detail header (default) |

The narrow race row reserves `--row-type-width` for the label so a long title wraps before it; that goes from 2.75rem to 3.25rem to fit the plate.

## Chip

A chip for a known type shows the plate only; the plate is `role="img"` with the full type name as `aria-label`, so the chip is announced as "World Cup", not "WC" (the count follows, as in "World Cup 4"). A chip for another type hides the plate from assistive technology and shows the full name, so the name is "Training", not "TRA Training". Inside a chip the plate drops its own tooltip (`title={null}`), so the chip's tooltip is the only one. Selected and partly selected states keep the border, fill and check or dash mark. The chip keeps `min-block-size: var(--touch-target-min)`.

## Colours

Colours stay the existing `race-<key>-bg`, `-fg` and `-stripe` tokens; the stripe is now drawn as the rim. Only `--race-3nc-stripe` changes, to a gradient of three near-black parts with white gaps. Text contrast does not change: the code keeps its paired background.

## Font

`@fontsource/barlow-condensed/800-italic.css` is imported in `src/main.ts`. It is one extra woff2 (latin subset, about 20 KB) loaded only when a label renders.
