import { expect, test } from '@playwright/test'

import { supportedLocales, t } from '@/app/i18n'
import { siteInfo } from '@/shared/site-info'

import { getBrokenWords } from './utils/getBrokenWords'
import { getMenuButton } from './utils/getHeaderControls'
import { setBrowserFontSize } from './utils/setBrowserFontSize'

for (const locale of supportedLocales) {
  const bookshelf = `/${locale}/bookshelf/`
  const posts = `/${locale}/posts/`
  const blogPosts = `${posts}blog/`
  for (const path of [posts, blogPosts, `${posts}2020/`, `${posts}content-test/`, bookshelf, `/${locale}/resume/`]) {
    test(`read ${path} › should fit narrow windows and larger browser fonts`, async ({ isMobile, page }) => {
      test.skip(isMobile, 'The sizes are set by the test')
      const main = page.getByRole('main')

      for (const fontSize of [16, 20, 24]) {
        await setBrowserFontSize(page, fontSize)
        await page.goto(path)
        await page.evaluate(() => document.fonts.ready)

        const widths = [320, 360, 390, 22 * fontSize - 1, 22 * fontSize]
        // Five rating stars next to a cover need more than 160px.
        if (fontSize === 16 && path !== bookshelf) widths.push(160)
        for (const width of widths) {
          await page.setViewportSize({ height: 800, width })
          const details = `${fontSize}px font, ${width}px window`
          expect.soft(await page.evaluate(() => document.documentElement.scrollWidth), details).toBe(width)
          if (fontSize === 16 && width >= 360) {
            expect.soft(await getBrokenWords(main), details).toEqual([])
          }
          const outside = await main.evaluate(element =>
            Array.from(element.querySelectorAll('h1, h2, h3, h4, p, li, time, pre, img, figcaption'))
              .filter(child => {
                const { left, right } = child.getBoundingClientRect()
                return left < 0 || right > window.innerWidth
              })
              .map(child => child.tagName)
          )
          expect.soft(outside, details).toEqual([])
        }
      }

      await page.setViewportSize({ height: 800, width: 320 })
      await getMenuButton(page).click()
      const close = page.getByRole('button', { name: t(locale, 'close') })
      await expect(close).toBeInViewport({ ratio: 1 })
      await close.click()
    })
  }

  test(`old link to a year of the posts (${locale}) › should still find its heading`, async ({ page }) => {
    await page.goto(`${posts}#notes-2020`)

    await expect(page.locator(':target')).toHaveText('2020')
  })

  test(`contact links of the resume (${locale}) › should fit two lines on a phone and say which ones open a new tab`, async ({
    page
  }) => {
    await page.setViewportSize({ height: 800, width: 393 })
    await page.goto(`/${locale}/resume/`)
    await page.evaluate(() => document.fonts.ready)

    const main = page.getByRole('main')
    const contacts = siteInfo.socialLinks.filter(({ showOnResumePage }) => showOnResumePage)
    const rows = new Set<number>()
    const session = await page.context().newCDPSession(page)
    const { root } = await session.send('DOM.getDocument')
    for (const { content, url } of contacts) {
      const link = main.getByRole('link', { exact: true, name: content })
      await expect(link).toHaveAttribute('href', url)
      await expect(link).toHaveAccessibleDescription(url.startsWith('https:') ? t(locale, 'opensInNewTab') : '')
      // Chromium adds a space to the name at a `<wbr>`. Playwright works out names itself and misses it.
      const query = { accessibleName: content, nodeId: root.nodeId, role: 'link' }
      expect((await session.send('Accessibility.queryAXTree', query)).nodes, content).toHaveLength(1)
      // A hyphen at a line break would read as a part of the address.
      await expect(link).toHaveCSS('hyphens', 'none')
      rows.add((await link.boundingBox())!.y)
    }
    expect(rows.size).toBe(2)
  })

  test(`header of the resume (${locale}) › should keep words whole with very large text`, async ({
    isMobile,
    page
  }) => {
    test.skip(isMobile, 'The sizes are set by the test')
    const header = page.getByRole('main').locator('header')

    for (const [fontSize, width] of [
      [16, 160],
      [24, 320],
      [32, 320]
    ]) {
      await setBrowserFontSize(page, fontSize)
      await page.setViewportSize({ height: 800, width })
      await page.goto(`/${locale}/resume/`)
      await page.evaluate(() => document.fonts.ready)

      const details = `${fontSize}px font, ${width}px window`
      expect.soft(await getBrokenWords(header), details).toEqual([])
      expect.soft(await page.evaluate(() => document.documentElement.scrollWidth), details).toBe(width)
    }
  })

  test(`tap near the edge of a post title (${locale}) › should open the post`, async ({ page }) => {
    await page.goto(blogPosts)
    const row = page.getByRole('main').getByRole('list', { name: '2020' }).getByRole('listitem').first()
    await row.click({ position: { x: 8, y: 2 } })
    await expect(page.getByRole('article')).toBeVisible()
  })

  test(`browse posts by keyboard (${locale}) › should reach a named list and skip to the article after navigation`, async ({
    baseURL,
    page
  }) => {
    await page.goto(blogPosts)
    const main = page.getByRole('main')
    const rss = main.getByRole('link', { exact: true, name: 'RSS' })
    await expect(rss).toHaveAccessibleDescription(t(locale, 'opensInNewTab'))
    await expect(rss).toHaveAttribute('target', '_blank')
    await expect(rss).toHaveAttribute('href', `${baseURL}/${locale}/feed.xml`)

    const year = await main.getByRole('heading', { level: 2 }).innerText()
    const list = main.getByRole('list', { name: year })
    const post = list.getByRole('heading', { level: 3 }).getByRole('link')
    await page.evaluate(() => {
      document.addEventListener('astro:after-swap', () => document.body.setAttribute('data-swapped', ''), {
        once: true
      })
    })
    await post.focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('body')).toHaveAttribute('data-swapped', '')
    await expect(page.getByRole('article')).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: t(locale, 'skipLink') })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(main).toBeFocused()

    const article = main.getByRole('article')
    await expect(article.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expect(article.locator('pre').first()).toHaveAttribute('tabindex', '0')
    await article.getByRole('link', { name: t(locale, 'backToPosts') }).click()
    await expect(page).toHaveURL(new RegExp(`${posts}$`))
    await expect(list).toBeVisible()
  })
}
