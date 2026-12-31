# Design decisions

Approved, rejected and withdrawn exceptions to the rules of `@drimworks/ui` on this site. Only the owner of the design
system decides. A gap in `design-gaps.md` describes a need and approves nothing. The format is in
`node_modules/@drimworks/ui/design/use.md` § Design exceptions.

## Decisions

### resume-links-plain-in-print

- **Status:** Approved
- **Date:** 2026-12-31
- **Components:** Link
- **Scope:** `src/components/resume/ui/resume-header.astro`, `src/components/resume/ui/resume-item.astro`
- **Reason:** `Link` always shows an underline and has no input or token to print without one. The printed resume shows its
  links as plain text
- **Basis:** the owner chose this exception on 2026-12-31. The class works only in print, so the links keep their underline
  on screen. The printed pages and both PDFs look the same as before, and each link still works in the PDF. The ways
  without an exception fail: Chromium draws a line even when `--ui-border-width` is 0, and an inner element without the
  line puts each link into the PDF twice
- **Gap:** [Printed links without an underline](design-gaps-archive.md#printed-links-without-an-underline)
