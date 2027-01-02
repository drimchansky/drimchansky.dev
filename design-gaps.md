# Design-system gaps

## Open gaps

### Focus after following a link

- **Source:** `design/patterns/page.md` § Consumer obligations in `@drimworks/ui` 0.6.0
- **Component:** Page pattern
- **Scope:** every site route after an Astro page change
- **Reason:** moving focus to a title through a ref would require extra client code on static pages and would change
  the existing Tab order and Back behaviour
- **Need:** announce the destination and let keyboard users jump to its content
- **Actual result:** Astro announces the new title. Focus stays at the start of the page. The next Tab can reach the
  skip link, which moves focus to the main landmark
- **Expected result:** the pattern calls for moving focus to the title with `tabIndex={-1}` after navigation
- **Evidence:** `tests/e2e/content-layout.spec.ts` follows a post by keyboard and uses the skip link in both languages
- **Next step:** the design-system owner can document the static navigation case in the Page pattern
- **Decision needed:** none for this site. Keep the current keyboard behaviour

### Books hidden by CSS alone

- **Source:** the README of `@drimworks/ui` 0.6.0 § Filter a list without React, against
  `src/components/bookshelf/ui/book-list-script.astro`
- **Need:** a shared link such as `?type=fiction` never shows the other books first, also on a slow connection, and Back
  returns to the same book
- **Actual result:** the script writes the filter to `data-type-filter` on `<html>`, and rules in `content.css` hide the
  other books and the years without a match. The README's example sets `hidden` on every item. For a long list on a slow
  connection the README only advises a temporary mark, removed once `hidden` is set. The site keeps the mark, so a book
  that arrives later is hidden from its first frame and the script does not have to visit every row. On `popstate` the
  site also sends a `scroll` event first. Without the Navigation API, in Safari before 26.2 and Firefox before 147,
  Astro's router otherwise stores the place of the entry it leaves after the list has changed, and a later Back or
  Forward between two filters lands at another book. The example has the same order
- **Expected result:** the example can keep the mark and hide items by CSS alone, and it keeps the place between two
  filters in browsers without the Navigation API
- **Evidence:** `tests/e2e/bookshelf-url-filter.spec.ts` holds back a part of the page and checks every frame, and
  returns to a filtered list with Back and Forward
- **Next step:** compare the script with the example after every `@drimworks/ui` update
- **Decision needed:** none

### A long `Stack` that prints whole lines in Safari

- **Source:** `src/components/resume/ui/resume-positions.astro` and the `.resume-positions` rule in
  `src/app/styles/content.css`
- **Need:** a printed list that continues on the next page shows every line of text whole
- **Actual result:** Safari can cut a line of text in half when it splits CSS grids between two printed pages, and `Stack`
  uses one. The list of positions on the resume is therefore the site's own `ul` with margins
- **Expected result:** a long `Stack` prints without cut lines in Safari
- **Evidence:** both resumes printed with the WebKit of macOS had cut lines with `Stack` and have none with the `ul`.
  Playwright cannot print with WebKit, so no test covers this
- **Next step:** the design-system owner decides how `Stack` prints. Until then, build no printed list with it
- **Decision needed:** let `Stack` print as normal blocks, or document the fault in its contract

### Overlay content that fills the height below the Close button

- **Source:** `.site-menu` in `src/app/styles/design-system.css`, used in the phone menu
- **Component:** `NavigationOverlay` from `@drimworks/ui` 0.6.0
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
- **Component:** the script for `NavigationOverlay` from `@drimworks/ui` 0.6.0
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

### A list with lines between its items and no frame

- **Source:** `src/components/posts/ui/feed-list.astro` and the `.feed-list` and `.feed-post` rules in
  `src/app/styles/feed.css`
- **Need:** a reader sees where one post in the feed ends and the next one begins, although the posts differ in length
  and have no frame
- **Actual result:** the contract of `Stack` in `@drimworks/ui` 0.6.0 excludes lines between its children. `Surface` with
  `divided` has them, but it also draws a frame and a background. The feed is therefore the site's own `ul` with
  `role="list"`. Its items carry the space and the line, both with public tokens
- **Expected result:** a public list or layout puts a line between its items without a frame
- **Evidence:** `design/layouts/stack.md` § Behaviour and states, and `design/components/surface.md`. The pictures of
  `tests/visual/posts-page.spec.ts` show the feed
- **Next step:** the design-system owner decides whether the library needs such a list
- **Decision needed:** let `Stack` or `Surface` separate items by a line alone, or document that the site draws it

### Words that stay whole when space is short

- **Source:** `.theme-control` and `.home-profile` in `src/app/styles/design-system.css`, `src/pages/[lang]/index.astro`,
  `src/pages/404.astro`, and `src/components/resume/ui/resume-header.astro`
- **Component:** `SegmentedControl`, `Text`, `Heading` and `Link` from `@drimworks/ui` 0.6.0
- **Scope:** the phone theme control, the home name, intro and social links, both 404 headings, and the name and addresses
  on the resume
- **Reason:** the package sets `overflow-wrap: anywhere` on all four, so a word breaks at any letter before the element takes
  more space. The contract of `SegmentedControl` asks for labels that fit in one row, but not how to keep that with a
  larger browser font
- **Need:** visitors with a large browser font or a zoomed page read whole words
- **Actual result:** the site gives the theme options less padding below 19rem, through `--ui-space-md` on its own wrapper.
  On the home page it uses the row for low windows only from 40rem, because the intro has no minimum width there. The
  site's own elements inside the name, the intro and the links turn the package's rule off, so their words stay whole.
  The name also gets smaller where its widest word would not fit, with that word's width written down for each language,
  because `Heading` has no size that follows the space. In a 320 px window with a 24 px font, the Russian theme labels
  still break. On the 404 pages a span keeps the heading words whole, and the digits stop growing at 60vw so they fit.
  The Russian heading also stops growing at 22vw because the fallback font needs more room for «Страница». The
  name on the resume has such a span too and stops growing at 20vw. The addresses below it break after `/` or `@`
- **Expected result:** the options give up padding before a label breaks, a heading gets smaller before a word breaks, and
  text keeps its words whole in a flex row
- **Evidence:** `tests/e2e/mobile-menu.spec.ts` and `tests/e2e/page-output.spec.ts` look for broken words at three font
  sizes. At 320 px with a 32 px font the 404 pages used to overflow by 37 px and «Страница» split. The 404 tests
  cover 16 to 32 px, with and without the heading font, and 200% zoom at 320 px. Without the cap the fallback font
  on Linux makes «Страница» 324 px wide in a 320 px window at a 32 px browser font. `tests/e2e/content-layout.spec.ts`
  checks the name and the addresses on the resume with a 16 px font at 160 px, and with 24 and 32 px fonts at 320 px
- **Next step:** the design-system owner decides whether the components handle this themselves. Until then, run these
  specs after every `@drimworks/ui` update
- **Decision needed:** let the ordinary `SegmentedControl` shrink its padding, and break words only where a single word is
  wider than its container

### A hover colour that differs from the current page

- **Source:** the two `nav a:not([aria-current])` rules in `src/app/styles/design-system.css`, and `.posts-switch` in
  `src/app/styles/feed.css`
- **Component:** `NavigationLink` from `@drimworks/ui` 0.6.0
- **Scope:** the links to other pages in the site header, in the phone menu and in the switch above the posts
- **Reason:** the component fills a hovered link and the current one with the same token, `--ui-color-accent-subtle`. The
  site's fill for the current page is white or near-black, which a hovered link without an outline hardly shows: white
  on the light header has a contrast of 1.07:1, and in the dark phone menu the fill equals the background
- **Need:** a visitor sees which link is under the pointer, in the header and in the phone menu, in both themes
- **Actual result:** the site sets that public token on every navigation link that is not the current page. The library
  renders these links, so this departs from its rule to set tokens on the site's own elements only. The selector uses
  nothing but the documented native link and its `aria-current`. The current link keeps a quiet grey border. The site
  sets `--ui-color-accent-text` around the navigation alone so the active theme keeps its stronger border. In the dark
  header the border needs a slightly lighter grey than `--ui-color-border-strong` to reach 3:1 against the header.
  The switch above the posts has the same problem. It keeps the fill, and the site underlines its own label inside the
  hovered link
- **Expected result:** a hovered link has its own public colour token
- **Evidence:** `tests/e2e/site-colours.spec.ts` checks the hover fill and the fill of the current page in both themes, in
  the header and in the phone menu
- **Next step:** the design-system owner decides on a separate hover token. Until then, run this spec after every
  `@drimworks/ui` update
- **Decision needed:** add a public hover colour for `NavigationLink`, or document that hover and the current page share
  one colour

### Styles of components that the site does not use

- **Source:** the import of `@drimworks/ui/styles.css` in `src/app/styles/tailwind.css`
- **Component:** the stylesheet of `@drimworks/ui` 0.6.0
- **Scope:** the first visit to every page
- **Reason:** the package ships the styles of all its components in one file. Version 0.5.0 added charts, popups and other
  components that the site does not use
- **Need:** a visitor downloads only the styles that the site uses
- **Actual result:** the site's stylesheet has 15.9 KB after gzip. The update from 0.4.1 to 0.6.0 made it 1.8 KB larger.
  About 5.2 KB of it belong to components that no page uses
- **Expected result:** a site can load the tokens and only the styles of the components it uses
- **Evidence:** builds of the same pages with 0.4.1 and 0.6.0. The release notes of 0.5.0 name the same growth
- **Next step:** the design-system owner decides how to offer the styles in parts. Until then, compare the size of the
  stylesheet after every `@drimworks/ui` update. To measure it, run the test "first visit to the home page" in
  `tests/e2e/page-output.spec.ts`, which attaches the size to its report as `css` in `page-weight.json`
- **Decision needed:** offer the styles of each component or group of components as a public file of its own
