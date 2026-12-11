# color-tokens Specification

## Purpose
Defines where the app's colours come from: a palette of named colour primitives, role-based colour tokens built only from that palette, and the rule, enforced in CI, that components use those tokens instead of colour literals without losing contrast.

## Requirements

### Requirement: Colors come from a palette
The app SHALL define every raw color value once, as a `--palette-*` custom property in `src/styles/palette.css`. `palette.css` SHALL contain only `--palette-*` declarations with hex values.

#### Scenario: Palette primitive
- **WHEN** `palette.css` defines `--palette-cyan-500: #1c9ad6`
- **THEN** lint and the palette guard test pass

#### Scenario: Non-primitive in the palette
- **WHEN** `palette.css` defines `--color-primary: #1c9ad6`
- **THEN** the palette guard test fails

### Requirement: Colors are defined as design tokens
The app SHALL define all role-based color tokens as CSS custom properties in `src/styles/colors.css`, built only from palette primitives (`var(--palette-*)`, or `color-mix()` of them) or from other color tokens in the same file. A token MAY alias another token, as `--color-error: var(--color-danger)` does.

#### Scenario: Token lookup
- **WHEN** a component needs a color
- **THEN** it uses a `var(--color-*)` token (or a `--race-*`, `--badge-*`, `--hero-*` token) defined in `colors.css`

#### Scenario: A needed color has no token
- **WHEN** a developer needs a color role not covered by existing tokens
- **THEN** they add a token in `colors.css` (and, for a new color, a primitive in `palette.css`) instead of writing a literal in the component

#### Scenario: Component uses a palette primitive
- **WHEN** a component contains `color: var(--palette-cyan-500)`
- **THEN** the palette guard test fails

#### Scenario: Raw value in the token file
- **WHEN** `colors.css` defines `--color-white: #fff`
- **THEN** `npm run stylelint` fails with a `color-no-hex` error

### Requirement: Components use tokens only
Components (`.svelte`), stylesheets (`.css`) and TypeScript modules SHALL NOT contain literal color values (hex, `rgb()`/`hsl()`-style functions, or named colors other than `transparent`, `currentColor`, `inherit`, `none`).

#### Scenario: Hex color in a component
- **WHEN** a `.svelte` file contains `color: #2563eb`
- **THEN** `npm run stylelint` fails with a `color-no-hex` error

#### Scenario: Functional color in a component
- **WHEN** a `.svelte` file contains `box-shadow: 0 0 0 3px rgb(37 99 235 / 10%)`
- **THEN** `npm run stylelint` fails with a `function-disallowed-list` error

#### Scenario: Named color in a component
- **WHEN** a `.svelte` file contains `color: white`
- **THEN** `npm run stylelint` fails with a named-color error

#### Scenario: Token usage passes
- **WHEN** a component uses `color: var(--color-text-primary)` and `background: transparent`
- **THEN** `npm run stylelint` passes

#### Scenario: Alpha variant of a token
- **WHEN** a component needs a translucent variant of a token
- **THEN** it uses `color-mix(in srgb, var(--color-primary) 10%, transparent)` (or a dedicated token) and lint passes

### Requirement: The palette is the only exemption
Literal colors SHALL be permitted only in `src/styles/palette.css`.

#### Scenario: Palette definition
- **WHEN** `palette.css` defines `--palette-white: #fff`
- **THEN** lint passes for that file

### Requirement: TypeScript does not hold color literals
Non-test `.ts` files under `src/` SHALL NOT contain hex colors or color functions (`rgb()`, `hsl()`, `hwb()`, `lab()`, `lch()`, `oklab()`, `oklch()`, `color()` and their alpha forms). Named colors in TypeScript are not checked. Status and category colors SHALL be expressed as token names or `var(--color-*)` references.

#### Scenario: Registration status color
- **WHEN** `registration-status.ts` provides a color for "Registration Open"
- **THEN** it returns a `var(--color-status-open)` reference (or a key mapped to it), not `#047857`

#### Scenario: Guard test
- **WHEN** a non-test `.ts` file under `src/` contains a hex color such as `#fff` or `#FFF` (matched case-insensitively, as `#[0-9a-f]{3,8}` with the `i` flag) or a color function such as `rgb(` or `hsl(`
- **THEN** the Vitest guard test fails

### Requirement: Enforcement runs in CI
The Stylelint color rules SHALL run in CI and fail the CI job on violation. The job is a required status check on `master`.

#### Scenario: PR introduces a raw color
- **WHEN** a pull request adds a literal color to a component
- **THEN** the CI lint job fails

### Requirement: Accessibility contrast is preserved
Text/background token pairs used for status and form feedback SHALL meet WCAG AA contrast (4.5:1 for normal text). Badge colors (`--badge-*-bg`) are solid backgrounds with white text. Other pairs without an automated check are checked by whoever changes the token and confirmed in code review. The `--color-status-*` tokens are text colors that no component renders at the moment.

#### Scenario: Status badge
- **WHEN** any `--badge-*-bg` token is used as a solid background with the badge text color (`--badge-fg`)
- **THEN** the pair has contrast ≥ 4.5:1, and `src/tests/badge-contrast.scan.test.ts` fails if it does not

#### Scenario: Confirm Import rows
- **WHEN** the E2E test "the Confirm Import rows are readable and list details under the title" in `e2e/specs/admin.spec.ts` runs
- **THEN** it fails if any text on the Confirm Import rows has contrast below 4.5:1 against its row

### Requirement: Admin-chosen type colors
A color stored on an event type whose color an admin picked (`custom_color` is true) SHALL be applied at runtime through a custom property set on the label, not as a literal in a component or `.ts` file. A built-in type that has not been customised keeps its design tokens. The label text color SHALL be chosen from the design tokens by contrast against that color, at least 4.5:1.

#### Scenario: Runtime color
- **WHEN** a customised type has color `#f97316`
- **THEN** the label sets it through a custom property, uses the dark foreground token (`--type-fg-dark`, contrast above 4.5:1), and the guard tests for color literals still pass
