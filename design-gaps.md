# Design-system gaps

## Open gaps

### Theme choice that works before any script loads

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

### Overlay content that fills the height below the Close button

- **Source:** `.site-menu` in `src/app/styles/design-system.css`, used in the phone menu
- **Component:** `NavigationOverlay` from `@drimworks/ui` 0.3.0
- **Scope:** the phone menu
- **Reason:** the component has no public way to let its content fill the rest of the screen, and its contract does not
  document the space below the Close button
- **Need:** the language link and the theme control sit at the bottom of the screen, within reach of a thumb, and the
  Close button takes the exact place of the Menu button
- **Actual result:** the site calculates the height that is left: the screen without the overlay's padding, border, Close
  button and the space below that button. The calculation repeats the overlay's internal layout. For the place of the
  Close button the site sets `--ui-navigation-overlay-padding` to separate values for the top, the sides and the bottom,
  which the contract does not mention. The height calculation reads the top value from a property of the site,
  `--menu-padding-top`, because other styles may set a component token but not read it. The page loses its scrollbar while
  the menu is open. Where the scrollbar took up space, the script keeps that space free, so that the menu does not get
  wider. Close still misses the place of Menu in two cases. On a phone, a page that scrolls sideways makes the menu as
  wide as the page, so Close moves right. In a window with a classic scrollbar that is too short for the menu but not for
  the page, the menu's own scrollbar moves Close left
- **Expected result:** the overlay's content can fill the height below the Close button without a calculation, and the
  contract covers separate paddings per side
- **Evidence:** `tests/visual/mobile-menu.spec.ts` shows the open menu in both languages, and
  `tests/e2e/mobile-menu.spec.ts` compares the places of the two buttons
- **Next step:** the design-system owner decides how content can fill the overlay. Until then, compare the open menu after
  every `@drimworks/ui` update
- **Decision needed:** offer a content area that fills the overlay, or document the space its header takes. Also document
  whether the padding may differ per side

### Words that stay whole when space is short

- **Source:** `.theme-control` and `.home-profile` in `src/app/styles/design-system.css`
- **Component:** `SegmentedControl`, `Text` and `Heading` from `@drimworks/ui` 0.3.0
- **Scope:** the theme control in the phone menu, and the name and the intro on the home page
- **Reason:** the package sets `overflow-wrap: anywhere` on all three, so a word breaks at any letter before the element takes
  more space. The contract of `SegmentedControl` asks for labels that fit in one row, but not how to keep that with a
  larger browser font
- **Need:** visitors with a large browser font or a zoomed page read whole words
- **Actual result:** the site gives the theme options less padding below 19rem, through `--ui-space-md` on its own wrapper.
  On the home page it uses the row for low windows only from 40rem, because the intro has no minimum width there. The
  site's own elements around the name and the links turn the package's rule off, so their words stay whole. The name also
  gets smaller where its widest word would not fit, with that word's width written down for each language, because
  `Heading` has no size that follows the space. In a 320 px window with a 24 px font, the Russian theme labels still
  break
- **Expected result:** the options give up padding before a label breaks, a heading gets smaller before a word breaks, and
  text keeps its words whole in a flex row
- **Evidence:** `tests/e2e/mobile-menu.spec.ts` and `tests/e2e/page-output.spec.ts` look for broken words at three font
  sizes
- **Next step:** the design-system owner decides whether the components handle this themselves. Until then, run these
  specs after every `@drimworks/ui` update
- **Decision needed:** let the ordinary `SegmentedControl` shrink its padding, and break words only where a single word is
  wider than its container

### A hover colour that differs from the current page

- **Source:** the two `nav a:not([aria-current])` rules in `src/app/styles/design-system.css`
- **Component:** `NavigationLink` from `@drimworks/ui` 0.3.0
- **Scope:** the links to other pages in the site header and in the phone menu
- **Reason:** the component fills a hovered link and the current one with the same token, `--ui-color-accent-subtle`. The
  site's fill for the current page is white or near-black, which a hovered link without an outline hardly shows: white
  on the light header has a contrast of 1.07:1, and in the dark phone menu the fill equals the background
- **Need:** a visitor sees which link is under the pointer, in the header and in the phone menu, in both themes
- **Actual result:** the site sets that public token on every navigation link that is not the current page. The library
  renders these links, so this departs from its rule to set tokens on the site's own elements only. The selector uses
  nothing but the documented native link and its `aria-current`
- **Expected result:** a hovered link has its own public colour token
- **Evidence:** `tests/e2e/site-colours.spec.ts` checks the hover fill and the fill of the current page in both themes, in
  the header and in the phone menu
- **Next step:** the design-system owner decides on a separate hover token. Until then, run this spec after every
  `@drimworks/ui` update
- **Decision needed:** add a public hover colour for `NavigationLink`, or document that hover and the current page share
  one colour
