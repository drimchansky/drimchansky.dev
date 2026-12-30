# Design-system gaps

## Open gaps

### Focus after following a link

- **Source:** `design/patterns/page.md` § Consumer obligations in `@drimworks/ui` 0.4.1
- **Component:** Page pattern
- **Scope:** every site route after an Astro page change
- **Reason:** moving focus to a title through a ref would require extra client code on static pages and would change
  the existing Tab order and Back behaviour
- **Need:** announce the destination and let keyboard users jump to its content
- **Actual result:** Astro announces the new title. Focus stays at the start of the page. The next Tab can reach the
  skip link, which moves focus to the main landmark
- **Expected result:** the pattern calls for moving focus to the title with `tabIndex={-1}` after navigation
- **Evidence:** `tests/e2e/content-layout.spec.ts` follows a note by keyboard and uses the skip link in both languages
- **Next step:** the design-system owner can document the static navigation case in the Page pattern
- **Decision needed:** none for this site. Keep the current keyboard behaviour

### Typography and spacing in notes

- **Source:** `src/app/styles/content.css` and the notes archive and article routes
- **Need:** preserve the reading width, year groups, article spacing, Shiki code, figures and untranslated notice
- **Actual result:** the archive uses the unframed List row pattern with a heading around each Link. Container,
  Heading and Callout use public tokens on site wrappers. Prose needs additional rules for native Markdown elements,
  including adjacent headings, heading anchors, quotes, square inline code and image shadows
- **Expected result:** a reading layout can keep these type sizes and vertical gaps through public inputs
- **Evidence:** `src/pages/[lang]/notes.astro`, `src/pages/[lang]/notes/[note].astro` and `tests/visual/note-page.spec.ts`
- **Next step:** check the native element rules and the Callout border mix after each library update
- **Decision needed:** none. The site owns the typography of its notes

### Overlay content that fills the height below the Close button

- **Source:** `.site-menu` in `src/app/styles/design-system.css`, used in the phone menu
- **Component:** `NavigationOverlay` from `@drimworks/ui` 0.4.1
- **Scope:** the phone menu
- **Reason:** the component has no public way to let its content fill the rest of the screen, and its contract does not
  document the space below the Close button
- **Need:** the language link and the theme control sit at the bottom of the screen, within reach of a thumb, and the
  Close button takes the exact place of the Menu button
- **Actual result:** the site calculates the height that is left: the screen without the overlay's padding, border, Close
  button and the space below that button. The calculation repeats the overlay's internal layout. For the place of the
  Close button the site sets `--ui-navigation-overlay-padding` to separate values for the top, the sides and the bottom,
  which the contract does not mention. The height calculation reads the top value from a property of the site,
  `--menu-padding-top`, because other styles may set a component token but not read it. On a phone, a page that
  scrolls sideways makes the menu as wide as the page, so Close stands further right than Menu
- **Expected result:** the overlay's content can fill the height below the Close button without a calculation, and the
  contract covers separate paddings per side
- **Evidence:** `tests/visual/mobile-menu.spec.ts` shows the open menu in both languages, and
  `tests/e2e/mobile-menu.spec.ts` compares the places of the two buttons
- **Next step:** the design-system owner decides how content can fill the overlay. Until then, compare the open menu after
  every `@drimworks/ui` update
- **Decision needed:** offer a content area that fills the overlay, or document the space its header takes. Also document
  whether the padding may differ per side

### The phone menu next to a visible scrollbar

- **Source:** `navigationOverlayScript()` in `src/shared/ui/head.astro`, used for the phone menu
- **Component:** the script for `NavigationOverlay` from `@drimworks/ui` 0.4.1
- **Scope:** the phone menu in windows narrower than 768px, on computers where scrollbars take up space
- **Reason:** while the menu is open, the script always keeps the space of the page's scrollbar free. Where the browser
  cannot do that, it pins the page in place instead, and the page then counts as scrolled to its top
- **Need:** the Close button takes the exact place of the Menu button, and Back returns to the place where the visitor was
- **Actual result:** when the menu is taller than the window, it gets a scrollbar of its own next to the free space, so
  Close stands 15px left of Menu. In Safari before 18.2, Back opens the page at its top after the visitor has scrolled
  down and followed a link in the menu
- **Expected result:** the script keeps no space free where the menu has its own scrollbar, and Back returns to the same
  place in every browser
- **Evidence:** both cases were measured in Chromium with visible scrollbars, the second one without support for
  `scrollbar-gutter`. The README of the package describes the second one. `tests/e2e/mobile-menu.spec.ts` covers a window
  that is high enough for the menu
- **Next step:** the design-system owner decides on the first case. Until then, measure both after every `@drimworks/ui`
  update
- **Decision needed:** compare the width of the open menu with the page before the script keeps the space free

### Words that stay whole when space is short

- **Source:** `.theme-control` and `.home-profile` in `src/app/styles/design-system.css`, and `src/pages/404.astro`
- **Component:** `SegmentedControl`, `Text`, `Heading` and `Link` from `@drimworks/ui` 0.4.1
- **Scope:** the phone theme control, the home name, intro and social links, and both 404 headings
- **Reason:** the package sets `overflow-wrap: anywhere` on all four, so a word breaks at any letter before the element takes
  more space. The contract of `SegmentedControl` asks for labels that fit in one row, but not how to keep that with a
  larger browser font
- **Need:** visitors with a large browser font or a zoomed page read whole words
- **Actual result:** the site gives the theme options less padding below 19rem, through `--ui-space-md` on its own wrapper.
  On the home page it uses the row for low windows only from 40rem, because the intro has no minimum width there. The
  site's own elements around the name and the links turn the package's rule off, so their words stay whole. The name also
  gets smaller where its widest word would not fit, with that word's width written down for each language, because
  `Heading` has no size that follows the space. In a 320 px window with a 24 px font, the Russian theme labels still
  break. On the 404 pages a span keeps the heading words whole, and the digits stop growing at 60vw so they fit.
  The Russian heading also stops growing at 22vw because the fallback font needs more room for «Страница»
- **Expected result:** the options give up padding before a label breaks, a heading gets smaller before a word breaks, and
  text keeps its words whole in a flex row
- **Evidence:** `tests/e2e/mobile-menu.spec.ts` and `tests/e2e/page-output.spec.ts` look for broken words at three font
  sizes. At 320 px with a 32 px font the 404 pages used to overflow by 37 px and «Страница» split. The 404 tests
  cover 16 to 32 px, with and without the heading font, and 200% zoom at 320 px. Without the cap the fallback font
  on Linux makes «Страница» 324 px wide in a 320 px window at a 32 px browser font
- **Next step:** the design-system owner decides whether the components handle this themselves. Until then, run these
  specs after every `@drimworks/ui` update
- **Decision needed:** let the ordinary `SegmentedControl` shrink its padding, and break words only where a single word is
  wider than its container

### A hover colour that differs from the current page

- **Source:** the two `nav a:not([aria-current])` rules in `src/app/styles/design-system.css`
- **Component:** `NavigationLink` from `@drimworks/ui` 0.4.1
- **Scope:** the links to other pages in the site header and in the phone menu
- **Reason:** the component fills a hovered link and the current one with the same token, `--ui-color-accent-subtle`. The
  site's fill for the current page is white or near-black, which a hovered link without an outline hardly shows: white
  on the light header has a contrast of 1.07:1, and in the dark phone menu the fill equals the background
- **Need:** a visitor sees which link is under the pointer, in the header and in the phone menu, in both themes
- **Actual result:** the site sets that public token on every navigation link that is not the current page. The library
  renders these links, so this departs from its rule to set tokens on the site's own elements only. The selector uses
  nothing but the documented native link and its `aria-current`. The current link keeps a quiet grey border. The site
  sets `--ui-color-accent-text` around the navigation alone so the active theme keeps its stronger border. In the dark
  header the border needs a slightly lighter grey than `--ui-color-border-strong` to reach 3:1 against the header
- **Expected result:** a hovered link has its own public colour token
- **Evidence:** `tests/e2e/site-colours.spec.ts` checks the hover fill and the fill of the current page in both themes, in
  the header and in the phone menu
- **Next step:** the design-system owner decides on a separate hover token. Until then, run this spec after every
  `@drimworks/ui` update
- **Decision needed:** add a public hover colour for `NavigationLink`, or document that hover and the current page share
  one colour
