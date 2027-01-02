# Project Spec: drimchansky.dev

## Objective

- Personal website and portfolio powered by Astro with multi-language support (en/ru)
- Features: blog (posts), resume with PDF generation, bookshelf, i18n routing

## Tech Stack

- Astro 7, TypeScript (strict), Tailwind CSS 4, MDX
- `@drimworks/ui` (design system) and React 19, used only while building: pages ship static HTML and no React
- Content collections with Zod validation (resume, posts, xPosts, books, general)
- Cloudflare Pages deployment

## Commands

- Dev: `pnpm dev`
- Build: `pnpm build` (runs `astro check && astro build`)
- Lint: `pnpm lint` (astro check + ESLint + Stylelint)
- Format: `pnpm format` (Prettier + ESLint fix + Stylelint fix)
- Unit tests: `pnpm test:unit` (Vitest, files in `src/**/*.test.ts` and `scripts/**/*.test.ts`)
- E2E tests: `pnpm test:e2e` (Playwright, Desktop + Mobile Chrome; needs Docker)
- Visual tests: `pnpm test:visual` (Playwright visual regression; needs Docker)
- Update snapshots: `pnpm test:visual:update` (needs Docker)
- Full suite: `pnpm test` (lint + unit + e2e + visual)
- One e2e spec without Docker: see [Local e2e runs](#local-e2e-runs)
- Icons: `pnpm icons` (regenerates favicons, app icons and the manifest from the brand mark)

## Project Structure

- `src/app/` – Layouts, global styles, i18n config
- `src/pages/` – Astro page routes (language-prefixed)
- `src/components/` – Feature components (resume, bookshelf, posts, header)
- `src/shared/` – Shared UI, utilities, assets, icons
- `src/content/` – Content collections and Zod schemas
- `src/plugins/` – Custom Astro/rehype plugins (figure-caption, localized-404, posts-weight, resume-pdf)
- `tests/e2e/` – Playwright end-to-end tests
- `tests/visual/` – Playwright visual regression tests
- `public/` – Static assets, Cloudflare `_headers`, `_redirects` and `_routes.json`
- `functions/` – Cloudflare Pages Functions
- `scripts/` – Icon generator, the Docker-based Playwright runner and the Pages preview helper
- `design-gaps.md` – Needs the design system does not cover, and exceptions to its rules
- `design-gaps-archive.md` – Closed entries of that journal, each with its status, date and basis
- `design-decisions.md` – Approved, rejected and withdrawn exceptions to the design system's rules. Only the owner of
  the design system decides about them

## Design system

Every page uses `@drimworks/ui`. Read `node_modules/@drimworks/ui/design/use.md` before you change how a page looks, and
record a missing capability or an exception in `design-gaps.md`.

- **Imports:** `src/shared/ui/` holds only `avatar.astro` and `head.astro`. ESLint stops every Astro file from importing
  anything else from there, so a component comes from the library or lives in its feature's folder
- **Static by default:** render library components in `.astro` files without a `client:` directive, so they ship no
  JavaScript. `tests/e2e/page-output.spec.ts` limits the scripts of a first visit to the home page and keeps React off
  every page. The build still writes React's client file to `_astro/`, but no page loads it
- **Scripts:** `src/shared/ui/head.astro` puts the library's own scripts for the phone menu and the theme into the
  `<head>` of every page. Keep them inline and add no second script for the same work
- **Phone menu:** `src/components/header/ui/mobile-menu.astro` renders the library's closed dialog and the Menu button,
  marked with `data-overlay-trigger`. Keep the dialog before the button, so a tap works while the page is still loading.
  The menu closes when CSS hides the button, and focus moves to the row marked with `data-desktop-navigation`
- **Cascade layers:** `tailwind.css` orders them as `theme, base, ui, components, utilities`. Unlayered CSS beats the
  library and utilities such as `print:hidden`, so put host rules in `@layer components`. Use `design-system.css` for
  the shell and `content.css` for content pages
- **Posts:** the list of blog posts is a `Stack` named by each year. Keep the title link inside the level 3 heading.
  For the feed see [Posts and copies from X](#posts-and-copies-from-x).
  The post body uses `Prose`, with native Markdown elements styled under `.post-body`. Verify the text language of
  untranslated entries. The test post in Russian is in Russian even though it shows the untranslated notice
- **Old addresses of posts:** the section was called Notes and lived under `/notes/`. Browsers keep the 301s from there,
  so never change or reverse one. `src/shared/legacy-notes.ts` lists the ten posts that existed then. Add no later post
  to it. Three places use these slugs: `functions/_middleware.ts` forwards addresses with a language, `public/_redirects`
  has an exact rule for every other one, and the feeds keep the old address as the id, so readers do not show an old post
  as new. The ids of the year headings start with `notes-` for the same reason: old links to a year still work
- **Bookshelf:** one script, `book-list-script.astro`, owns the filter. It sets `data-type-filter` on `<html>`, and only
  CSS hides books. Every page renders it in the `<head>` before Astro's router, so Back finds the list already filtered,
  and the bookshelf renders it once more right after the buttons, so they work while the page is still loading. Exactly
  one button is pressed, and each count is the number of books that its filter shows, skipped ones included. Test Back
  in Firefox and WebKit too, because CI runs only Chromium
- **Resume:** one page serves the screen and both PDFs, which the build prints from it. Print uses smaller text and gaps,
  no underlines, and leaves out the header, the download button and the durations. After a change, compare both PDFs of
  a normal build: two A4 pages each, with the same text and links. A test build makes no PDFs. Print the page from Safari
  too, because it cuts lines of text when it splits grids between two pages
- **Package updates:** after every update of `@drimworks/ui`:
  - Do what the open entries in `design-gaps.md` ask for after an update
  - Compare `book-list-script.astro` with the library's README § Filter a list without React and with
    `design/components/filter-chip.md` § Use without React
  - Check the posts: the elements styled under `.post-body`, and the border colour of the notice on untranslated posts
  - Check the rows of the bookshelf
  - Compare the resume page, both PDFs and a print from Safari with those from before the update
  - Look at every changed Linux picture before you accept it
- **Customization:** set public `--ui-*` tokens on a host element around the component; never style a `ui-*` class.
  Only `designSystemException` puts a class on a component, and only with an approved record in `design-decisions.md`
- **Colours:** `colors.css` sets the site's own palette on the library's `--ui-color-*` tokens, and that palette stays.
  Tokens that it does not list keep the library's value. Use `--ui-color-*` in new styles. After a colour change,
  measure the pairs in "Re-verify contrast" of the library's README in both themes

### Theme

- The library's theme script is the only owner: it sets `data-ui-theme` on `<html>` before the body is parsed, stores the
  choice under `color-theme` (`light`, `auto` or `dark`), and follows Astro navigation and other tabs. Auto removes the
  attribute
- A theme control is a fieldset of static radios with `data-theme-control`, rendered `disabled` because it does nothing
  without scripts. The script enables it and checks the stored option while the page is still being parsed. Give
  each control on a page its own radio name, because the browser keeps only one checked option per name
- Print always uses the light colours

## Posts and copies from X

`/posts/` has two states, and the number of copies decides between them:

- **Without a copy** it is the list of blog posts from `src/pages/[lang]/posts.astro`. Nothing on the site, in the
  Markdown versions or in the `llms` files mentions the feed
- **With a copy** `src/pages/[lang]/posts/[...view].astro` builds `/posts/` as the feed of the newest 30 posts,
  `/posts/blog/` as the list of blog posts, and one page per year with all its posts. Test builds are always in this
  state. A copy has no page of its own: its date links to `/posts/<year>/#x-<number>`, which never changes

Rules for both:

- **A copy** is one file in `src/content/x-posts/` for both languages, named after the number of the post, such as
  `1234567890.md`. Its fields are in `src/content.config.ts`. The text may hold only paragraphs, line breaks and links to
  web pages. Put a backslash before a character that Markdown would read as formatting. Anything else stops the build
- **Test copies** have `isTestOnly: true` and numbers of 25 digits, which no post on X has. Invent their texts and
  pictures
- **Names of blog posts:** `blog` and four digits are taken by the lists, so the build refuses such a post
- **Stylesheet:** the rules of the feed are in `src/app/styles/feed.css`. Only its pages import it, so no other page
  downloads it. Do not move them into `content.css`, and do not export a component that imports this file from
  `src/components/posts/index.ts`
- **Words that become styles:** Tailwind reads every file in `src`, comments and tests included, so a word such as the
  name of a display value adds a rule to every page. It skips `src/content/x-posts/`. After a change, compare the
  size of `_astro/*.css` in a normal build with the one from before
- **Nothing from X:** the pages load no script, picture or frame from there. They only link to it

### Weight of the posts

Every build adds up the gzip bytes of HTML, styles and scripts for a first visit to each page of Posts
(`src/plugins/posts-weight.ts`) and prints a line such as `[posts-weight] /en/posts/2026/ 40,734 of 53,756 bytes`.

- The feed, `/posts/blog/` and the pages of the years stop the build above 53,756 bytes and warn above 48,000
- Blog posts, and `/posts/` without a copy, are only reported. A later blog post has no limit
- `Lint` and `Test` see only the test posts. So before a merge that changes posts, copies, shared styles or packages,
  read these lines in the log of the PR's "Deploy PR preview" job, and check that the job ran for the last commit. If it
  was skipped or is older, run a normal build of that commit
- If a page is too heavy, also after an update of a package: the last good release stays online. Compare the HTML,
  styles and scripts with those of that release and repair the cause. Do not raise the limit, leave out posts or
  break the links to a year. If the posts alone are too much, ask how to split the year

## Local e2e runs

Without Docker, run named e2e specs in the installed Chromium (`pnpm exec playwright install chromium`) against a fresh
test build. Build with the same `SITE_URL` as the run, because it is part of the Markdown links:

```sh
TESTING=true SITE_URL=http://localhost:4321 pnpm exec astro build
pnpm exec astro preview --background
SITE_URL=http://localhost:4321 pnpm exec playwright test tests/e2e/mobile-menu.spec.ts
pnpm exec astro preview stop
```

Start the preview yourself as above: in an agent's shell `astro preview` always moves to the background, and Playwright
then reports that its web server exited early.

The visual baselines are Linux images. When Docker is not available, take changed ones from the `playwright-report`
artifact of the PR's CI run: use the actual images, never the diffs or local macOS captures, and check each change
before committing it.

## Icons

`src/shared/assets/brand/mark.svg` is the only hand-authored icon asset. After changing it, run `pnpm icons` to
regenerate `public/icon.svg`, `public/favicon.ico`, `public/apple-touch-icon.png`, `public/icon-192.png`,
`public/icon-512.png`, `public/icon-maskable-512.png`, `public/manifest.webmanifest` and `src/shared/site-icons.ts`.
Commit all generated outputs and never edit them by hand.

- The mark is the dark circle (`#1c1b19`) followed by the light (`#eeeeee`) EB Garamond SemiBold N,
  converted to an outline and expanded outward by 8 of 512 units so its thin stem stays visible at 16 px
- The first path's fill is the tile colour: it backs the opaque Apple and maskable icons and becomes `THEME_COLOR`
  for the `theme-color` meta. Generation fails when the letter leaves the maskable safe circle (radius 40% of the
  canvas)
- Icon and manifest URLs carry `?v=` with the first eight hex digits of each file's SHA-256 so browsers fetch a
  changed file; `head.astro` reads them from `src/shared/site-icons.ts`
- `scripts/generate-icons.ts` calls `@drimworks/app-icons`, which only accepts `svg` and `path` elements,
  `xmlns`/`viewBox` on the root, `d` and a six-digit hex `fill` on each path, and a square viewBox

## PR previews

Same-repository PRs into `main` deploy to the Cloudflare Pages `pr-<number>` alias after lint and tests pass (the
`preview` job in `.github/workflows/ci.yaml`). `scripts/pages-preview.ts` checks eligibility, posts the preview comment
and deletes the PR's preview deployments when it closes (`.github/workflows/preview-cleanup.yaml`).

- `check` requires the Pages project's production branch to be `main` and its Git preview deployments to be off
- The Cloudflare API token must be able to read the Pages project and create and delete its deployments
- Cleanup runs on `pull_request`, because GitHub blocks `pull_request_target` in public repositories by default. It
  checks out the default branch's copy of the helper, so changes to the helper apply only after merge
- No cleanup runs when a PR closes with merge conflicts or with a skip instruction such as `[skip ci]` in its head
  commit message (GitHub starts no `pull_request` run), or when Dependabot closes it (no Actions secrets). If that PR
  had a preview, wait until no "Deploy PR preview" job is running for it, then remove the preview by hand from an
  up-to-date `main`, with `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` exported (prints nothing on success):
  `GITHUB_EVENT_NAME=pull_request GITHUB_REPOSITORY=drimchansky/drimchansky.dev PR_NUMBER=<number> GITHUB_TOKEN="$(gh auth token)" node scripts/pages-preview.ts cleanup`
- Push CI runs only on `main`; other branches are checked only through a PR into `main`, so branches without one, and
  PRs into other bases, run no CI
- `check` skips a run once a newer run exists for the same PR branch and head commit, so re-run the newest run to
  redeploy
- Retargeting a PR to `main` starts no run; push again, or close and reopen it, to get CI and a preview
- Runs triggered by Dependabot (PRs it opens or rebases) deploy no preview because they receive no Actions secrets;
  a re-run keeps Dependabot as the actor, so push to the branch yourself, or close and reopen the PR, to deploy one

## Boundaries

- ✅ Always: Before commits, run Prettier and ESLint on the changed files, Stylelint on the changed CSS and Astro files
  under `src`, and the unit tests that cover the changes; follow existing ESLint/Prettier/Stylelint config
- Agents leave the full runs to the PR's required checks: `pnpm lint` and `pnpm test:unit` to `Lint`; `pnpm build`,
  `pnpm test:e2e` and `pnpm test:visual` to `Test`. Of the two Playwright suites, run locally only the e2e specs that
  cover the change, and still update changed visual baselines: with Docker by `pnpm test:visual:update`, otherwise from
  the PR's CI run ([Local e2e runs](#local-e2e-runs))
- Agents run a normal build, `SITE_URL=https://drimchansky.dev pnpm build`, when a change could break the PDFs, shared
  styles and fonts included, or could break real posts or books in a way that the test ones would not show. This
  includes updates of packages and build configuration that the site build uses, but not of tools such as ESLint or
  Vitest. `Test` misses these problems, because its build makes no PDFs and renders only test posts and books
- ⚠️ Ask first: Adding dependencies, modifying content collection schemas, changing i18n routing
