# Design-system gaps: archive

## Closed gaps

### Theme choice that works before any script loads

- **Status:** Resolved
- **Closed:** 2026-12-29
- **Basis:** `@drimworks/ui` 0.4.0
- **Source:** `src/components/header/ui/theme-control.astro`, used in the header row and in the phone menu
- **Component:** `SegmentedControl` from `@drimworks/ui` 0.3.0
- **Scope:** the two theme controls of the site header
- **Reason:** the package documents this component only as a hydrated island, because it receives `onChange`. Hydrating
  it costs about 69 KB of compressed React code on every page, and a choice made before hydration looks selected
  without being applied
- **Need:** a visitor changes the theme as soon as the header is visible, on a page that ships no React
- **Actual result:** the site renders the control as static HTML with `disabled`, `value="auto"` and an empty
  `onChange`. The script in `src/shared/ui/head.astro` enables each `[data-theme-control]` fieldset while the page is
  parsed, checks the matching radio in it and listens for `change`. Without scripts the control stays disabled
- **Expected result:** the contract covers static rendering, with a stable radio `name`, `value` and checked style, or
  offers a script-free theme control
- **Evidence:** `tests/e2e/color-theme-change.spec.ts` covers a choice made before the scripts load, reload, navigation,
  a second tab and blocked storage; `tests/e2e/theme-bootstrap.spec.ts` covers a page that arrives slowly;
  `tests/e2e/header-semantics.spec.ts` covers the page without scripts; `tests/e2e/page-output.spec.ts` keeps React off
  every page
- **Next step:** the design-system owner decides whether static rendering becomes part of the contract. Until then, check
  both controls after every `@drimworks/ui` update
- **Decision needed:** support static rendering of `SegmentedControl`, or provide another script-free theme control

### Phone menu that works without React in the browser

- **Status:** Resolved
- **Closed:** 2026-12-29
- **Basis:** `@drimworks/ui` 0.4.0
- **Source:** `src/components/header/ui/mobile-menu.astro`
- **Component:** `NavigationOverlay` and `Button` from `@drimworks/ui` 0.3.0
- **Scope:** the phone menu and its Menu button
- **Reason:** the package opens and closes this overlay only through React, which costs a phone about 72 KB of
  compressed code for one menu, and a tap made before that code arrives does nothing
- **Need:** a visitor opens the menu as soon as the Menu button is visible, on a page that ships no React
- **Actual result:** the site renders the closed overlay as static HTML with `open={false}` and an empty `onClose`. An
  inline script calls `showModal()` and `close()` on the dialog. It also repeats the parts of the component's behaviour
  that visitors can notice: `aria-expanded`, focus return, and one action for a held Enter key. Safari shows the focus
  ring on Close after a tap too, also with the package's own component. After a tap or a click, the script therefore
  focuses the button again without the ring. The Close button has no public hook, so the script treats any button inside
  the dialog as Close
- **Expected result:** the contract covers static rendering, with a stable hook for the Close button, or offers a
  script-free or framework-free way to open and close the overlay
- **Evidence:** `tests/e2e/mobile-menu.spec.ts` covers the behaviour and fails if the menu does not have exactly one
  button; `tests/e2e/mobile-menu-loading.spec.ts` covers a tap while the page is still loading;
  `tests/e2e/page-output.spec.ts` keeps React off every page
- **Next step:** the design-system owner decides whether the overlay supports static rendering. Until then, run these
  specs and compare the open menu after every `@drimworks/ui` update
- **Decision needed:** support `NavigationOverlay` without React in the browser, or document that hosts must provide
  their own menu
