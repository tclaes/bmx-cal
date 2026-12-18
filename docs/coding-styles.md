## Coding styles

### Use the `/modern-web-guidance` skill for web platform code

Before writing or changing HTML, CSS or client-side JavaScript/TypeScript (including the markup, styles and DOM code inside `.svelte` components), run the `/modern-web-guidance` skill and follow what it returns. Web APIs change quickly, and patterns from memory or older examples are often outdated.

Use it for, among other things:

- Dialogs, modals, popovers, banners and toasts
- Forms, validation and autofill
- Accessibility (focus management, ARIA, keyboard handling)
- Layout and responsive design (container queries, anchor positioning)
- Animations, transitions and scroll effects
- Performance (Core Web Vitals, images, loading priority)
- Security-sensitive DOM code (sanitizing HTML)
- Dates and time zones

You do not need it for backend or tooling work: SQL and migrations, Supabase edge functions, Vite or TypeScript config, CI, scripts, or tests that do not touch the DOM.

### Keep it simple: KISS and YAGNI

- **KISS (Keep It Simple):** choose the most straightforward solution that works. Prefer plain functions and clear names over clever constructs or extra layers.
- **YAGNI (You Aren't Gonna Need It):** build only what is needed now. No speculative options, abstractions, parameters or configuration "for later"; add them when a real use case appears.

### Prefer early returns over if/else

Avoid `if/else` constructions where possible. Handle the special or failing cases first and return early, so the main path reads top to bottom without nesting:

```ts
// Avoid
function label(state: UpdateState): string {
  if (state === 'mandatory') {
    return t.updateRequired;
  } else {
    if (state === 'optional') {
      return t.newVersion;
    } else {
      return t.latestVersion;
    }
  }
}

// Prefer
function label(state: UpdateState): string {
  if (state === 'mandatory') return t.updateRequired;
  if (state === 'optional') return t.newVersion;
  return t.latestVersion;
}
```

Use a lookup object when every branch only maps a value to another value.

### Always handle a catch block

A `catch` block, or a promise `.catch()` handler, never swallows an error silently. It must do at least one of these with the error:

- **Log it** with a message prefix naming the area, for example `console.warn('[selection] Could not save the selection on this device.', error)`. Use this when the app carries on with a fallback.
- **Report it** to the user with a translated message. Do not show the raw error text: it can contain internal detail (see `toUserMessage`). Log the raw error as well, so the failure can still be diagnosed.
- **Rethrow it**, or pass it on, so the caller decides.

If ignoring the error is really the right thing, say so with a reason on the block: `// ignored: <reason>`. A comment that only says "ignore" or "keep going" is not enough, and an empty catch is never allowed.

```ts
// Avoid
try {
  localStorage.setItem(KEY, value);
} catch {
  // ignore
}

// Prefer
try {
  localStorage.setItem(KEY, value);
} catch (error) {
  // Storage can be unavailable (private mode): the in-memory value still works.
  console.warn('[selection] Could not save the selection on this device.', error);
}
```

The `local/no-swallowed-errors` ESLint rule (`eslint-rules/no-swallowed-errors.js`, run by `npm run sheriff`) enforces this in `src`, test files excepted. It reports a catch, or a `.catch()` handler written inline, that does not read its error and has no `// ignored: <reason>` comment inside it. Only assigning to the error, such as `error = null`, does not count as reading it. A marker without a reason is reported too. In a short arrow handler, put the marker as a block comment: `.catch(() => /* ignored: <reason> */ undefined)`.

### Prefer native HTML over hand-built behaviour

When the platform has an element or API for something, use it instead of rebuilding it with `div`s and JavaScript. For example, the mandatory update dialog (`UpdateRequired.svelte`) uses `<dialog>` with `showModal()`, which provides the top layer, page inertness and focus handling, so no custom focus trap, `inert` toggling or extra z-index is needed. The optional banner (`UpdatePrompt.svelte`) is a non-modal `<dialog open>`, so the app stays usable.

### Split smart and dumb components

Split components into two kinds: smart components that decide *what* happens, and dumb components that decide *how it looks*. Also called container and presentational components.

- **Smart components** know about the app. They read stores, call services, navigate, check access and keep state that matters beyond themselves. They pass data down as props and handle the events coming back. Pages and feature components in `src/features/` and layout components such as `Navigation.svelte` are smart.
- **Dumb components** only render what they are given. Everything comes in through `$props()` (data, flags, snippets), and anything the user does goes out through a callback prop (`onclick`, `onselect`). They hold at most local UI state, such as whether a dropdown is open. They do not import stores, services, the router (`$app/navigation`, `$app/state`) or Supabase themselves. They may call shared helpers that take all their inputs as arguments, such as `getRaceTypeKey` or `canRegister`, even when the barrel they come from (`@shared/utils`) loads the i18n `locale` store on import. Helpers that read a store themselves, such as `formatDate`, which reads `locale`, are not for `src/libs/ui/`: format in the parent and pass the result as a prop. Components in `src/libs/ui/` are dumb.

A dumb component is easy to reuse and to test: render it with props and check the output, with nothing to mock. When a component starts mixing data work and markup, move the markup into a dumb child and keep the data work in the parent.

For example, `Navigation.svelte` is smart: it reads `authStore`, decides which links the user may see, signs out and navigates. Each link is a dumb `NavLink.svelte`, which gets `href`, `variant`, `active` and `onclick` as props and only renders the link:

```svelte
<!-- Avoid: the link checks the route and navigates itself -->
<a class:active={page.url.pathname === item.path} href={item.path} onclick={() => goto(item.path)}>…</a>

<!-- Prefer: the parent decides; the link only renders -->
<NavLink variant="nav" href={item.path} active={isNavItemActive(item, route)} onclick={handleNav}>
  {$t.nav[item.labelKey]}
</NavLink>
```

Text comes in as props too, already translated: the components in `src/libs/ui/` do not read `$t`, so the parent picks the label.

Keep it proportional (see KISS and YAGNI): a small component that is used once and does both is fine. Split when it helps reuse, testing or reading, not by default.

### Project conventions

- Colours come from `var(--color-*)` tokens in `src/styles/colors.css`, which are built from the `--palette-*` primitives in `src/styles/palette.css` (never use `--palette-*`, hex, `rgb()`, `hsl()` or named colors in components). Spacing, radii, shadows and z-indexes come from tokens in `src/styles/variables.css`. Do not hardcode values in components.
- Touch targets are at least 44px (`--touch-target-min`). Mobile comes first.
- All user-facing text goes through i18n (`nl`, `fr`, `en`).
- Module boundaries are enforced by Sheriff; see `docs/architecture.md` and `docs/contribute.md`.
- Components use Svelte 5 runes; the `sveltekit()` plugin in `vite.config.ts` compiles every component outside `node_modules` in runes mode (`dynamicCompileOptions`). `export let`, `$:` and `<slot>` then fail the build; `on:` directives and `createEventDispatcher` only give a deprecation warning, so keep the build free of Svelte warnings. Props come from `$props()`, local state from `$state`, computed values from `$derived`, and side effects from `$effect`. A component tells its parent about something with a callback prop named `on<event>` (`onsave`, `onclose`), not `createEventDispatcher`, and takes content as snippets (`children`, `{@render …}`), not slots. Wrap work that an effect only triggers in `untrack(...)`, so what that work reads does not re-run the effect.

### Review with the `/code-review-and-quality` skill when the implementation is done

When an implementation is finished (all tasks done, tests green) and before it is committed for a pull request, run the `/code-review-and-quality` skill on the change. It reviews five axes: correctness, readability, architecture, security and performance.

- Label every finding: **Critical** (blocks merge), required (no prefix), **Consider**, **Nit** or **FYI**.
- Fix every Critical and required finding before the PR is opened, or record why it is deferred.
- Follow-up changes after review feedback get a quick review too.

The skill lives in the project at `.claude/skills/code-review-and-quality/SKILL.md`. Source: [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) (`skills/code-review-and-quality`), copied on 2026-11-13. Do not edit it by hand; to update it, reinstall from the source and copy its `SKILL.md` over. Its "See Also" links (`references/security-checklist.md`, `references/performance-checklist.md`) and its mentions of the `security-and-hardening` and `performance-optimization` skills point to upstream resources that are not part of this repo. Ignore them; the five axes in the skill itself are the review standard here.

### About the `modern-web-guidance` skill

The skill lives in the project at `.claude/skills/modern-web-guidance/`, so every agent working in this repo has it.

- Source: [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance) (`skills/modern-web-guidance`), copied on 2026-11-13 from skill version `2026_11_09-5bcc021b`. Do not edit it by hand.
- It searches and retrieves guides through the CLI (`npx -y modern-web-guidance@latest search|retrieve …`), so it needs network access. `.claude/settings.json` allowlists exactly that command (`Bash(npx -y modern-web-guidance@latest:*)`); never widen it to a bare `npx *`.
- Only `SKILL.md` is kept in the repo. The guides are always fetched through the CLI (latest version), so the upstream `guides/` folder is not needed and is left out on purpose.
- To update it, reinstall from the source (for example `npx skills add GoogleChrome/modern-web-guidance`), copy only its `SKILL.md` over `.claude/skills/modern-web-guidance/SKILL.md` and update the version above.
