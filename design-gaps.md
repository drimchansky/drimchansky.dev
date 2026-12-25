# Design-system gaps

## Open gaps

### Theme choice that works before any script loads

- **Source:** `src/components/header/ui/theme-control.astro`, used in the header row and in the phone menu
- **Component:** `SegmentedControl` from `@drimworks/ui` 0.3.0
- **Scope:** the two theme controls of the site header
- **Reason:** the package documents this component only as a hydrated island, because it receives `onChange`. Hydrating
  it costs about 69 KB of compressed React code on every desktop page, and a choice made before hydration looks
  selected without being applied
- **Need:** a visitor changes the theme as soon as the header is visible, on a page that ships no React
- **Actual result:** the site renders the control as static HTML with `disabled`, `value="auto"` and an empty
  `onChange`. The script in `src/shared/ui/head.astro` enables each `[data-theme-control]` fieldset while the page is
  parsed, checks the matching radio in it and listens for `change`. Without scripts the control stays disabled
- **Expected result:** the contract covers static rendering, with a stable radio `name`, `value` and checked style, or
  offers a script-free theme control
- **Evidence:** `tests/e2e/color-theme-change.spec.ts` covers a choice made before the scripts load, reload, navigation,
  a second tab and blocked storage; `tests/e2e/theme-bootstrap.spec.ts` covers a page that arrives slowly;
  `tests/e2e/header-semantics.spec.ts` covers the page without scripts; `tests/e2e/page-output.spec.ts` keeps React off
  the desktop
- **Next step:** the design-system owner decides whether static rendering becomes part of the contract. Until then, check
  both controls after every `@drimworks/ui` update
- **Decision needed:** support static rendering of `SegmentedControl`, or provide another script-free theme control

### Overlay content that fills the height below the Close button

- **Source:** `.site-menu` in `src/app/styles/design-system.css`, used in the phone menu
- **Component:** `NavigationOverlay` from `@drimworks/ui` 0.3.0
- **Scope:** the phone menu
- **Reason:** the component has no public way to let its content fill the rest of the screen, and its contract does not
  document the space below the Close button
- **Need:** the language link and the theme control sit at the bottom of the screen, within reach of a thumb
- **Actual result:** the site calculates the height that is left: the screen without the overlay's padding, border, Close
  button and the space below that button. The calculation repeats the overlay's internal layout. The site also sets
  `--ui-navigation-overlay-padding` to the foundation token that the calculation reads, because other styles may set a
  component token but not read it
- **Expected result:** the overlay's content can fill the height below the Close button without a calculation
- **Evidence:** `tests/visual/mobile-menu.spec.ts` shows the open menu in both languages
- **Next step:** the design-system owner decides how content can fill the overlay. Until then, compare the open menu after
  every `@drimworks/ui` update
- **Decision needed:** offer a content area that fills the overlay, or document the space its header takes
