import type { APIRequestContext, Page, Response } from '@playwright/test'

import { expect, test } from '@playwright/test'
import { gzipSync } from 'node:zlib'

import { supportedLocales, t } from '@/app/i18n'
import { siteInfo } from '@/shared/site-info'

import { getMenuButton } from './utils/getHeaderControls'

/** Gzip bytes of the scripts a first visit to the home page may download, with the inline handler for early Menu taps. */
const SCRIPT_BUDGET = { desktop: 7300, phone: 85_000 }

const SCROLLBAR_WIDTH = 15
const ROW_WIDTHS = [320, 767, 768, 800, 849, 850, 900, 1024, 1280]

const getGzipSize = (content: Buffer | string) => gzipSync(content).length

/** Follows the static and dynamic imports of the menu island and its renderer, starting from the served page. */
const getIslandModules = async (request: APIRequestContext, pageUrl: string, html: string) => {
  const queue = [...html.matchAll(/(?:component|renderer)-url="([^"]+)"/g)].map(
    ([, url]) => new URL(url!, pageUrl).href
  )
  expect(queue.length).toBeGreaterThan(1)

  const modules = new Set<string>()
  for (let url = queue.pop(); url; url = queue.pop()) {
    if (modules.has(url)) continue
    modules.add(url)
    const source = await (await request.get(url)).text()
    for (const [, path] of source.matchAll(/(?:from|import)\s*\(?\s*["'`](\.{0,2}\/[^"'`]+\.js)["'`]/g)) {
      queue.push(new URL(path!, url).href)
    }
  }

  return modules
}

const getInlineScripts = (page: Page, html: string) =>
  page.evaluate(source => {
    const scripts = new DOMParser().parseFromString(source, 'text/html').querySelectorAll<HTMLScriptElement>('script')

    return [...scripts]
      .filter(({ src, type }) => !src && (!type || type === 'module' || type === 'text/javascript'))
      .map(script => ({ content: script.textContent, isEarlyTap: script.matches('[data-early-menu-tap]') }))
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
    const labels = [...header.querySelectorAll('a [data-nosnippet], [data-menu-trigger], label > span')].filter(
      isVisible
    )

    return {
      controls: [...header.querySelectorAll('a, button, fieldset')].filter(isVisible).map(toBox),
      height: header.getBoundingClientRect().height,
      labels: labels.map(label => ({ lines: countLines(label), text: label.textContent.trim() })),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    }
  })

for (const locale of supportedLocales) {
  test(`first visit to the home page (${locale}) › should stay within the script budget`, async ({
    baseURL,
    isMobile,
    page,
    request
  }) => {
    const scripts: Response[] = []
    const styles: Response[] = []
    page.on('response', response => {
      const type = response.request().resourceType()
      if (type === 'script') scripts.push(response)
      if (type === 'stylesheet') styles.push(response)
    })

    const html = await (await page.goto(`/${locale}/`))!.text()
    await page.waitForLoadState('networkidle')
    if (isMobile) {
      await getMenuButton(page).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await page.waitForLoadState('networkidle')
    }

    const downloads = await Promise.all(
      scripts.map(async response => ({ gzip: getGzipSize(await response.body()), url: response.url() }))
    )
    const inline = await getInlineScripts(page, html)
    const earlyTap = inline.filter(({ isEarlyTap }) => isEarlyTap)
    const earlyTapSize = earlyTap.reduce((total, { content }) => total + getGzipSize(content), 0)
    const total = downloads.reduce((sum, { gzip }) => sum + gzip, earlyTapSize)
    const report = {
      css: (await Promise.all(styles.map(async style => getGzipSize(await style.body())))).reduce((a, b) => a + b, 0),
      downloads,
      earlyTap: earlyTapSize,
      otherInline: getGzipSize(
        inline
          .filter(({ isEarlyTap }) => !isEarlyTap)
          .map(({ content }) => content)
          .join('\n')
      ),
      total
    }
    await test.info().attach('page-weight.json', {
      body: JSON.stringify(report, null, 2),
      contentType: 'application/json'
    })

    expect(earlyTap).toHaveLength(1)
    expect(total, JSON.stringify(report)).toBeLessThanOrEqual(isMobile ? SCRIPT_BUDGET.phone : SCRIPT_BUDGET.desktop)

    const islandModules = await getIslandModules(request, `${baseURL}/${locale}/`, html)
    const requestedIslandModules = downloads.filter(({ url }) => islandModules.has(url))
    expect(requestedIslandModules).toHaveLength(isMobile ? islandModules.size : 0)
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

  test(`open the home page (${locale}) › should tell screen readers that social links open a new tab`, async ({
    page
  }) => {
    await page.goto(`/${locale}/`)

    const main = page.getByRole('main')
    const notice = t(locale, 'opensInNewTab')
    for (const { name } of siteInfo.socialLinks.filter(({ showOnHomePage }) => showOnHomePage)) {
      await expect(main.getByRole('link', { exact: true, name })).toHaveAccessibleDescription(notice)
    }
    await expect(main.getByText(notice)).toBeHidden()
  })

  test(`print the resume (${locale}) › should leave out the site header`, async ({ page }) => {
    await page.goto(`/${locale}/resume/`)
    await expect(page.locator('#header')).toBeVisible()

    await page.emulateMedia({ media: 'print' })

    await expect(page.locator('#header')).toHaveCSS('display', 'none')
    await expect(page.getByRole('link', { name: t(locale, 'skipLink') })).toBeHidden()
  })
}
