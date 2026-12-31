import type { APIRequestContext, Page, Response } from '@playwright/test'

import { expect, test } from '@playwright/test'
import { gzipSync } from 'node:zlib'

import { supportedLocales, t } from '@/app/i18n'
import { trackNetwork } from '@/shared/functions/trackNetwork'
import { siteInfo } from '@/shared/site-info'

import { getBrokenWords } from './utils/getBrokenWords'
import { getMenuButton } from './utils/getHeaderControls'
import { setBrowserFontSize } from './utils/setBrowserFontSize'

/** The budget counts gzip bytes, including the inline menu script. */
const SCRIPT_BUDGET = 7200

/** React marks its elements with this name, so it stays in every minified copy. */
const REACT_MARK = /react\.(transitional\.)?element/

const SCROLLBAR_WIDTH = 15
const ROW_WIDTHS = [320, 767, 768, 800, 849, 850, 900, 1024, 1280]

const HOME_SIZES = [
  ...[320, 360, 375, 393].map(width => ({ height: 800, width })),
  ...[320, 360, 480, 568, 640, 740, 844, 960].map(width => ({ height: 320, width }))
]

const LARGE_FONT_SIZES = [20, 24]

const getGzipSize = (content: Buffer | string) => gzipSync(content).length

const getScripts = async (request: APIRequestContext, pages: { html: string; url: string }[]) => {
  const queue = pages.flatMap(({ html, url }) =>
    [...html.matchAll(/="([^"]+\.js)"/g)].map(([, path]) => new URL(path!, url).href)
  )
  const scripts = new Map<string, string>()
  for (let url = queue.pop(); url; url = queue.pop()) {
    if (scripts.has(url)) continue
    const source = await (await request.get(url)).text()
    scripts.set(url, source)
    for (const [, path] of source.matchAll(/(?:from|import)\s*\(?\s*["'`](\.{0,2}\/[^"'`]+\.js)["'`]/g)) {
      queue.push(new URL(path!, url).href)
    }
  }

  return scripts
}

/** Returns the pages of the sitemap and both 404 pages, which it leaves out. */
const getPages = async (request: APIRequestContext, baseURL: string) => {
  const sitemap = await (await request.get('/sitemap-0.xml')).text()
  const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url!).pathname)
  expect(paths.length).toBeGreaterThan(supportedLocales.length)

  return Promise.all(
    [...paths, '/missing/', '/ru/404.html'].map(async path => {
      const url = new URL(path, baseURL).href

      return { html: await (await request.get(url)).text(), url }
    })
  )
}

const getInlineScripts = (page: Page, html: string) =>
  page.evaluate(source => {
    const scripts = new DOMParser().parseFromString(source, 'text/html').querySelectorAll<HTMLScriptElement>('script')

    return [...scripts]
      .filter(({ src, type }) => !src && (!type || type === 'module' || type === 'text/javascript'))
      .map(script => script.textContent)
  }, html)

const getHeaderRow = (page: Page) =>
  page.evaluate(() => {
    const header = document.querySelector('#header')!
    const isVisible = (element: Element) => element.checkVisibility({ visibilityProperty: true })
    const toBox = (element: Element) => {
      const { bottom, height, left, right, top } = element.getBoundingClientRect()

      return { bottom, center: top + height / 2, left, right, text: element.textContent.trim(), top }
    }
    const countLines = (element: Element) => {
      const range = document.createRange()
      range.selectNodeContents(element)

      return new Set([...range.getClientRects()].map(({ bottom }) => Math.round(bottom))).size
    }
    const labels = [...header.querySelectorAll('a [data-nosnippet], [data-overlay-trigger], label > span')].filter(
      isVisible
    )

    return {
      controls: [...header.querySelectorAll('a, button, fieldset')].filter(isVisible).map(toBox),
      height: header.getBoundingClientRect().height,
      labels: labels.map(label => ({ lines: countLines(label), text: label.textContent.trim() })),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    }
  })

test('open any page › should load no React', async ({ baseURL, isMobile, request }) => {
  test.skip(isMobile, 'The served pages are the same at every width')

  const pages = await getPages(request, baseURL!)
  expect.soft(pages.filter(({ html }) => html.includes('<astro-island')).map(({ url }) => url)).toEqual([])
  const scripts = await getScripts(request, pages)
  expect(scripts.size).toBeGreaterThan(0)
  expect([...scripts].filter(([, source]) => REACT_MARK.test(source)).map(([url]) => url)).toEqual([])
})

test('give any page to a feed reader › should offer the feed of its language under the name of that feed', async ({
  baseURL,
  isMobile,
  request
}) => {
  test.skip(isMobile, 'The served pages are the same at every width')

  const pages = await getPages(request, baseURL!)
  const checkedPages = new Set<string>()
  for (const locale of supportedLocales) {
    const href = `${baseURL}/${locale}/feed.xml`
    const feed = await (await request.get(href)).text()
    const [, title] = feed.match(/<channel><title>([^<]+)<\/title>/)!
    const localePages = pages.filter(({ html }) => html.match(/<html\b[^>]*\slang="([^"]+)"/)?.[1] === locale)
    expect(localePages.length).toBeGreaterThan(1)

    for (const { html, url } of localePages) {
      checkedPages.add(url)
      const [link] = html.match(/<link [^>]*type="application\/rss\+xml"[^>]*>/) ?? []
      expect.soft(link, url).toContain(` title="${title}"`)
      expect.soft(link, url).toContain(` href="${href}"`)
    }
  }
  expect(pages.filter(({ url }) => !checkedPages.has(url)).map(({ url }) => url)).toEqual([])
})

for (const locale of supportedLocales) {
  test(`first visit to the home page (${locale}) › should stay within the script budget`, async ({
    isMobile,
    page
  }) => {
    const scripts: Response[] = []
    const styles: Response[] = []
    page.on('response', response => {
      const type = response.request().resourceType()
      if (type === 'script') scripts.push(response)
      if (type === 'stylesheet') styles.push(response)
    })
    const waitForQuietNetwork = trackNetwork(page)

    const html = await (await page.goto(`/${locale}/`))!.text()
    await waitForQuietNetwork()
    if (isMobile) {
      await getMenuButton(page).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await waitForQuietNetwork()
    }

    const downloads = await Promise.all(
      scripts.map(async response => ({ gzip: getGzipSize(await response.body()), url: response.url() }))
    )
    const inline = await getInlineScripts(page, html)
    const menuScripts = inline.filter(content => content.includes('data-overlay-trigger'))
    expect(menuScripts).toHaveLength(1)
    const menuSize = getGzipSize(menuScripts[0]!)
    const total = downloads.reduce((sum, { gzip }) => sum + gzip, menuSize)
    const report = {
      css: (await Promise.all(styles.map(async style => getGzipSize(await style.body())))).reduce((a, b) => a + b, 0),
      downloads,
      menu: menuSize,
      otherInline: getGzipSize(inline.filter(content => !menuScripts.includes(content)).join('\n')),
      total
    }
    await test.info().attach('page-weight.json', {
      body: JSON.stringify(report, null, 2),
      contentType: 'application/json'
    })

    expect(total, JSON.stringify(report)).toBeLessThanOrEqual(SCRIPT_BUDGET)
  })

  test(`header row at every width (${locale}) › should keep one line of controls without overflow`, async ({
    isMobile,
    page
  }) => {
    test.skip(isMobile, 'The widths are set by the test')
    await page.goto(`/${locale}/resume/`)
    await page.evaluate(() => document.fonts.ready)

    const cases = [...ROW_WIDTHS.map(width => ({ inset: 0, width })), { inset: SCROLLBAR_WIDTH, width: 768 }]
    for (const { inset, width } of cases) {
      await page.setViewportSize({ height: 700, width })
      // Classic scrollbars narrow the page without changing the width that media queries see.
      await page.evaluate(value => document.body.style.setProperty('margin-inline-end', `${value}px`), inset)

      const row = await getHeaderRow(page)
      const details = `${width}px, inset ${inset}px: ${JSON.stringify(row)}`
      expect(row.height, details).toBe(56)
      expect(row.overflow, details).toBeLessThanOrEqual(0)
      expect(row.controls, details).toHaveLength(width < 768 ? 1 : 6)
      expect(row.labels, details).toHaveLength(width < 768 ? 1 : 8)
      expect(
        row.labels.filter(({ lines }) => lines !== 1),
        details
      ).toEqual([])

      for (const [index, control] of row.controls.entries()) {
        expect(control.top, details).toBeGreaterThanOrEqual(0)
        expect(control.bottom, details).toBeLessThanOrEqual(row.height)
        expect(Math.abs(control.center - row.controls[0]!.center), details).toBeLessThanOrEqual(1)
        if (index > 0) expect(control.left, details).toBeGreaterThanOrEqual(row.controls[index - 1]!.right)
      }
    }
  })

  test(`header with a larger browser font (${locale}) › should grow with its links and cut nothing off`, async ({
    isMobile,
    page
  }) => {
    test.skip(isMobile, 'The widths are set by the test')
    await page.goto(`/${locale}/resume/`)
    await page.evaluate(() => document.fonts.ready)

    for (const fontSize of LARGE_FONT_SIZES) {
      await page.evaluate(value => document.documentElement.style.setProperty('font-size', `${value}px`), fontSize)

      for (const width of ROW_WIDTHS) {
        await page.setViewportSize({ height: 700, width })

        const row = await getHeaderRow(page)
        const details = `${fontSize}px font, ${width}px: ${JSON.stringify(row)}`
        expect(row.controls, details).toHaveLength(width < 768 ? 1 : 6)
        for (const control of row.controls) {
          expect(control.top, details).toBeGreaterThanOrEqual(0)
          expect(control.bottom, details).toBeLessThanOrEqual(row.height)
          expect(control.left, details).toBeGreaterThanOrEqual(0)
          expect(control.right, details).toBeLessThanOrEqual(width)
        }
      }
    }
  })

  test(`home page intro (${locale}) › should balance lines within 37.5rem`, async ({ page }) => {
    await page.goto(`/${locale}/`)
    const intro = page
      .getByRole('main')
      .getByRole('paragraph')
      .filter({ hasText: t(locale, 'intro') })
    await expect(intro).toHaveCSS('max-width', '600px')
    await expect(intro).toHaveCSS('text-wrap', 'balance')
  })

  for (const hasHeadingFont of [true, false]) {
    test(`404 page in a small window ${hasHeadingFont ? 'with' : 'without'} its heading font (${locale}) › should keep words whole and fit the window`, async ({
      isMobile,
      page
    }) => {
      test.skip(isMobile, 'The sizes are set by the test')
      if (!hasHeadingFont) await page.route('**/fonts/EBGaramond-*', route => route.abort())

      const heading = page.getByRole('heading', { level: 1, name: t(locale, 404) })
      for (const fontSize of [16, ...LARGE_FONT_SIZES, 28, 32]) {
        await setBrowserFontSize(page, fontSize)
        await page.goto(locale === 'ru' ? '/ru/404.html' : '/missing/')
        await page.evaluate(() => document.fonts.ready)

        for (const width of fontSize === 16 ? [160, 320, 360, 393] : [320, 360, 393]) {
          await page.setViewportSize({ height: 800, width })
          const details = `${fontSize}px font, ${width}px window`
          expect.soft(await getBrokenWords(page.getByRole('main')), details).toEqual([])
          expect.soft(await page.evaluate(() => document.documentElement.scrollWidth), details).toBe(width)
          const bounds = await heading.evaluate(element => {
            const range = document.createRange()
            range.selectNodeContents(element)
            const { left, right } = range.getBoundingClientRect()
            return { left, right }
          })
          expect.soft(bounds.left, details).toBeGreaterThanOrEqual(0)
          expect.soft(bounds.right, details).toBeLessThanOrEqual(width)
        }
      }
    })

    test(`home page in a small window ${hasHeadingFont ? 'with' : 'without'} its heading font (${locale}) › should keep words whole and not scroll sideways`, async ({
      isMobile,
      page
    }) => {
      test.skip(isMobile, 'The sizes are set by the test')
      if (!hasHeadingFont) await page.route('**/fonts/EBGaramond-*', route => route.abort())

      for (const fontSize of [16, ...LARGE_FONT_SIZES]) {
        await setBrowserFontSize(page, fontSize)
        await page.goto(`/${locale}/`)
        await page.evaluate(() => document.fonts.ready)

        for (const inset of [0, SCROLLBAR_WIDTH]) {
          await page.evaluate(value => document.body.style.setProperty('margin-inline-end', `${value}px`), inset)

          for (const size of HOME_SIZES) {
            await page.setViewportSize(size)

            const details = `${fontSize}px font, ${size.width}x${size.height}, inset ${inset}px`
            expect.soft(await getBrokenWords(page.getByRole('main')), details).toEqual([])
            expect
              .soft(
                // Clipping can hide overflow from the document's scroll width.
                await page.evaluate(() =>
                  [document.documentElement, document.querySelector('main > *')!].map(
                    ({ clientWidth, scrollWidth }) => scrollWidth - clientWidth
                  )
                ),
                details
              )
              .toEqual([0, 0])
          }
        }
      }
    })
  }

  test(`home page with a name wider than the page (${locale}) › should cut the name off and not scroll sideways`, async ({
    page
  }) => {
    await page.goto(`/${locale}/`)
    await page.getByRole('heading', { level: 1 }).evaluate(name => name.style.setProperty('font-size', '100vw'))

    const [documentOverflow, contentOverflow] = await page.evaluate(() =>
      [document.documentElement, document.querySelector('main > :first-child')!].map(
        ({ clientWidth, scrollWidth }) => scrollWidth - clientWidth
      )
    )
    expect(contentOverflow).toBeGreaterThan(0)
    expect(documentOverflow).toBe(0)
  })

  test(`open the home page (${locale}) › should tell screen readers which links open a new tab`, async ({ page }) => {
    await page.goto(`/${locale}/`)

    const main = page.getByRole('main')
    const notice = t(locale, 'opensInNewTab')
    const socialLinks = siteInfo.socialLinks.filter(({ showOnHomePage }) => showOnHomePage)
    const names = [t(locale, 'portrait'), ...socialLinks.map(({ name }) => name)]
    await expect(main.locator('a[target="_blank"]')).toHaveCount(names.length)
    for (const name of names) {
      await expect(main.getByRole('link', { exact: true, name })).toHaveAccessibleDescription(notice)
    }
    await expect(main.getByText(notice)).toBeHidden()
  })

  test(`open the home page (${locale}) › should name the portrait in its language`, async ({ page }) => {
    await page.goto(`/${locale}/`)

    await expect(page.getByRole('main').getByRole('img', { name: t(locale, 'portrait') })).toBeVisible()
  })

  test(`print the resume (${locale}) › should leave out the site header, the controls and the durations`, async ({
    page
  }) => {
    await page.goto(`/${locale}/resume/`)
    const main = page.getByRole('main')
    const download = main.getByRole('link', { name: t(locale, 'download') })
    const durations = page.getByTestId('resume-item-duration')
    const company = main.getByRole('listitem').filter({ has: durations }).first().getByRole('link')
    await expect(page.locator('#header')).toBeVisible()
    await expect(download).toBeVisible()
    await expect(durations.first()).toBeVisible()
    await expect(company).toHaveCSS('text-decoration-line', 'underline')

    await page.emulateMedia({ media: 'print' })

    await expect(page.locator('#header')).toHaveCSS('display', 'none')
    await expect(page.getByRole('link', { name: t(locale, 'skipLink') })).toBeHidden()
    await expect(download).toBeHidden()
    await expect(durations.filter({ visible: true })).toHaveCount(0)
    const links = await main.getByRole('link').filter({ visible: true }).all()
    expect(links.length).toBeGreaterThan(1)
    for (const link of links) await expect(link).toHaveCSS('text-decoration-line', 'none')
  })
}
