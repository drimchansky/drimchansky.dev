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

### Filter buttons with one always on

- **Status:** Resolved
- **Closed:** 2026-12-31
- **Basis:** `@drimworks/ui` 0.6.0, whose contract covers such a group and whose `staysPressed` sets the pointer. The
  counts have an entry of their own below
- **Source:** `src/components/bookshelf/ui/book-filter.astro` and `book-list-script.astro`, against
  `design/components/filter-chip.md` § Consumer obligations in `@drimworks/ui` 0.4.1
- **Component:** `FilterChip`
- **Scope:** the three filter buttons on the English and Russian bookshelf
- **Reason:** the contract asks a group to release a pressed chip when it is pressed again. `SegmentedControl` always keeps
  one option, but has no counts
- **Need:** "All" is an obvious way back from a filter, and the pointer shows that a press on the button that is on changes
  nothing
- **Actual result:** the group has a third chip, "All", and exactly one chip is pressed. Pressing it again changes nothing,
  but the mouse shows a hand over it
- **Expected result:** a group of chips can have a chip for the whole list and keep one chip on, with an arrow over it
- **Evidence:** `tests/e2e/bookshelf-url-filter.spec.ts` checks the buttons and the pointer in both languages
- **Next step:** the design-system owner decides whether the contract covers such a group
- **Decision needed:** none for this site. Its owner chose three buttons with one always on

### Filter counts that leave out some books

- **Status:** Resolved
- **Closed:** 2026-12-31
- **Basis:** the site's owner chose to count every book in the list, and `prepareBooksList.ts` now does. The Markdown
  version of the page (`renderBookshelfMarkdown.ts`) and `llms-full.txt` use the same numbers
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

### Typography and spacing in notes

- **Status:** Dismissed
- **Closed:** 2026-12-31
- **Basis:** the library already allows what the site does: public tokens on the site's own elements, and the site's own
  rules for the native Markdown elements in `Prose`
- **Source:** `src/app/styles/content.css` and the notes archive and article routes
- **Need:** preserve the reading width, year groups, article spacing, Shiki code, figures and untranslated notice
- **Actual result:** the archive uses the unframed List row pattern with a heading around each Link. Container,
  Heading and Callout use public tokens on site wrappers. Prose needs additional rules for native Markdown elements,
  including adjacent headings, heading anchors, quotes, square inline code and image shadows
- **Expected result:** a reading layout can keep these type sizes and vertical gaps through public inputs
- **Evidence:** `src/pages/[lang]/notes.astro`, `src/pages/[lang]/notes/[note].astro` and `tests/visual/note-page.spec.ts`
- **Next step:** check the native element rules and the Callout border mix after each library update
- **Decision needed:** none. The site owns the typography of its notes

### Typography and spacing on the bookshelf

- **Status:** Dismissed
- **Closed:** 2026-12-31
- **Basis:** the library already allows what the site does: public tokens and spans on the site's own elements, and the
  site's own rules for the native elements in `Prose`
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

- **Status:** Dismissed
- **Closed:** 2026-12-31
- **Basis:** the library already allows what the site does: public tokens on the site's own elements, and the site's own
  rules for the native elements in `Prose`. The cut lines in print have an entry of their own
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

- **Status:** Resolved
- **Closed:** 2026-12-31
- **Basis:** the approved decision `resume-links-plain-in-print` in `design-decisions.md`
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
