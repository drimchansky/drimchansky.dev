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

### Filter counts that leave out some books

- **Source:** `src/components/bookshelf/ui/book-filter.astro`, against `design/components/filter-chip.md` § Consumer
  obligations in `@drimworks/ui` 0.6.0
- **Component:** `FilterChip`
- **Scope:** the three filter buttons on the English and Russian bookshelf
- **Reason:** the contract asks the host to keep `count` equal to the number of items the filter shows
- **Need:** the number on a button agrees with the list and with the year headings, which count every book
- **Actual result:** the counts leave out books that the owner gave up on, while the list still shows them with the badge
  "Did not finish"
- **Expected result:** each count equals the number of books that the filter shows
- **Evidence:** `tests/e2e/bookshelf-url-filter.spec.ts` checks the counts and the visible books in both languages.
  `prepareBooksList.test.ts` covers the counts
- **Next step:** a separate change makes the buttons count every book in the list, as the site's owner chose on
  2026-12-31. After every `@drimworks/ui` update, compare `filter-chip.md` § Use without React with the site's script
- **Decision needed:** none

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

### Typography and spacing on the bookshelf

- **Source:** `src/components/bookshelf/ui/book-item.astro` and the `.book-*` rules in `src/app/styles/content.css`
- **Need:** a dense list of covers with a title, an author, a rating, badges and a short description
- **Actual result:** the rows set public tokens on the site's own elements: lower line heights, square and lighter
  badges, smaller stars, and smaller text in `Prose`. `Text` and `Prose` wrap with `text-wrap: pretty`, which moves words
  to the next line on phones. A span inside each `Text` and a rule for the paragraphs of a description restore the normal
  wrapping
- **Expected result:** a dense row can keep these sizes through public inputs
- **Evidence:** `tests/visual/bookshelf-page.spec.ts`, and `tests/e2e/content-layout.spec.ts` for narrow windows and
  larger browser fonts
- **Next step:** check the rows after each library update
- **Decision needed:** none. The site owns the typography of its list

### Typography and spacing on the resume

- **Source:** `src/components/resume/ui/` and the `.resume*` rules in `src/app/styles/content.css`
- **Need:** a compact resume that reads well on screen and fits two A4 pages in print
- **Actual result:** the page sets public tokens on the site's own elements: the heading sizes of the other content
  pages, positions in the text font, and smaller text and gaps in print. The lists of a position keep their markers inside
  the text column, through a rule for the native `ul` in `Prose`. The list of positions is the site's own `ul` instead of
  `Stack`, because Safari cuts lines of text when it splits grids between two printed pages
- **Expected result:** a compact document can keep these sizes on screen and in print through public inputs, and a long
  `Stack` prints without cut lines
- **Evidence:** `tests/visual/resume-page.spec.ts`, and `tests/e2e/content-layout.spec.ts` for narrow windows and larger
  browser fonts
- **Next step:** compare the page, both PDFs and a print from Safari after each library update
- **Decision needed:** none. The site owns the typography of its resume

### Printed links without an underline

- **Source:** the print rule for `a` under `.resume` in `src/app/styles/content.css`, against
  `design/components/link.md` § Public API in `@drimworks/ui` 0.6.0
- **Component:** `Link`
- **Scope:** the contact and company links of the resume, only in print and in both PDFs
- **Reason:** the component always underlines a link and has no input or token to print it plain. Chromium draws a line of
  one pixel even when `--ui-border-width` is 0. An inner element with `display: inline-block` removes the line, but then
  each link appears twice in the PDF
- **Need:** the printed resume shows its links as plain text, and they still work in the PDF
- **Actual result:** the site removes the underline from the native links on that page in print. The library renders
  these links, so this departs from its rule to set tokens only
- **Expected result:** a link can be printed without an underline through a public input
- **Evidence:** `tests/e2e/page-output.spec.ts` prints the resume and checks a company link
- **Next step:** the design-system owner decides on a print option for `Link`. Until then, check both PDFs after every
  `@drimworks/ui` update
- **Decision needed:** offer a way to print links plain, or document that hosts may do it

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

### Words that stay whole when space is short

- **Source:** `.theme-control` and `.home-profile` in `src/app/styles/design-system.css`, `src/pages/404.astro`, and
  `src/components/resume/ui/resume-header.astro`
- **Component:** `SegmentedControl`, `Text`, `Heading` and `Link` from `@drimworks/ui` 0.6.0
- **Scope:** the phone theme control, the home name, intro and social links, both 404 headings, and the name and addresses
  on the resume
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

- **Source:** the two `nav a:not([aria-current])` rules in `src/app/styles/design-system.css`
- **Component:** `NavigationLink` from `@drimworks/ui` 0.6.0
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

### Styles of components that the site does not use

- **Source:** the import of `@drimworks/ui/styles.css` in `src/app/styles/tailwind.css`
- **Component:** the stylesheet of `@drimworks/ui` 0.6.0
- **Scope:** the first visit to every page
- **Reason:** the package ships the styles of all its components in one file. Version 0.5.0 added charts, popups and other
  components that the site does not use
- **Need:** a visitor downloads only the styles that the site uses
- **Actual result:** the site's stylesheet has 16.3 KB after gzip, 1.8 KB more than with 0.4.1. About 5.2 KB of it belong
  to components that no page uses
- **Expected result:** a site can load the tokens and only the styles of the components it uses
- **Evidence:** builds of the same pages with 0.4.1 and 0.6.0. The release notes of 0.5.0 name the same growth
- **Next step:** the design-system owner decides how to offer the styles in parts. Until then, compare the size of the
  stylesheet after every `@drimworks/ui` update
- **Decision needed:** offer the styles of each component or group of components as a public file of its own
