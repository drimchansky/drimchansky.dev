import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { supportedLocales, t } from '@/app/i18n'
import { X_ACCOUNT } from '@/shared/constants'

import { getHeaderControls } from './utils/getHeaderControls'

const COPIES = {
  address: '1000000000000000000000006',
  picture: '1000000000000000000000008',
  quote: '1000000000000000000000003',
  russian: '1000000000000000000000007',
  video: '1000000000000000000000005'
}
/** The test copies and the test post of each year, newest first. */
const YEARS = { 2019: 3, 2020: 6 }

const getCopy = (page: Page, id: string) =>
  page
    .getByRole('main')
    .getByRole('listitem')
    .filter({ has: page.locator(`a[href$="#x-${id}"]`) })

const loadPictures = async (main: Locator) => {
  for (const picture of await main.getByRole('img').all()) {
    await picture.scrollIntoViewIfNeeded()
    await expect.poll(() => picture.evaluate(element => (element as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  }
}

for (const locale of supportedLocales) {
  const posts = `/${locale}/posts/`

  test(`open Posts from the menu (${locale}) › should show blog posts and copies by year, newest first`, async ({
    isMobile,
    page
  }) => {
    await page.goto(`/${locale}/`)
    const controls = await getHeaderControls(page, isMobile)
    await controls.getByRole('link', { exact: true, name: t(locale, 'posts') }).click()
    await expect(page).toHaveURL(new RegExp(`${posts}?$`))

    const main = page.getByRole('main')
    await expect(main.getByRole('heading', { level: 1 })).toContainText(t(locale, 'posts'))
    await expect(main.getByRole('heading', { level: 2 })).toHaveText(['2020', '2019', t(locale, 'postsByYear')])
    for (const [year, count] of Object.entries(YEARS)) {
      const items = main.getByRole('list', { name: year }).getByRole('listitem')
      await expect(items).toHaveCount(count)
      const dates = await items.locator('time').evaluateAll(times => times.map(time => time.getAttribute('datetime')!))
      expect(dates).toEqual(dates.toSorted().reverse())
      expect(dates.every(date => date.startsWith(year))).toBe(true)
    }

    await main.getByRole('heading', { level: 3 }).getByRole('link').click()
    await expect(page).toHaveURL(new RegExp(`${posts}content-test/$`))
    await page.getByRole('link', { name: t(locale, 'backToPosts') }).click()
    await expect(page).toHaveURL(new RegExp(`${posts}$`))
  })

  test(`read the copies (${locale}) › should keep their language, lines, links and pictures`, async ({
    baseURL,
    page
  }) => {
    const otherSites: string[] = []
    page.on('request', request => {
      if (!request.url().startsWith(baseURL!) && !request.url().startsWith('data:')) otherSites.push(request.url())
    })
    await page.goto(posts)
    const main = page.getByRole('main')

    const other = locale === 'en' ? 'russian' : 'picture'
    await expect(getCopy(page, COPIES[other]).getByRole('paragraph').nth(1).locator('..')).toHaveAttribute(
      'lang',
      locale === 'en' ? 'ru' : 'en'
    )
    const own = locale === 'en' ? 'picture' : 'russian'
    await expect(getCopy(page, COPIES[own]).locator('[lang]')).toHaveCount(0)
    await expect(getCopy(page, COPIES.russian).getByRole('paragraph').nth(1)).toHaveText(
      'Тестовая копия на русском языке, с переносами строк:\n— первая строка\n— вторая строка',
      { useInnerText: true }
    )

    const address =
      'https://example.com/a-folder/another_folder/an-address-that-is-far-too-long-for-one-line-of-a-phone?first=1&second=two'
    const original = (id: string) => `https://x.com/${X_ACCOUNT}/status/${id}`
    for (const [id, name, href] of [
      [COPIES.address, address, address],
      [
        COPIES.address,
        `${t(locale, 'openOnX')} ${locale === 'en' ? 'July 2, 2020' : '2 июля 2020 г.'}`,
        original(COPIES.address)
      ],
      [COPIES.video, new RegExp(t(locale, 'watchVideoOnX')), original(COPIES.video)],
      // Without a date: that of the copy would pass for the date of the quoted post.
      [COPIES.quote, t(locale, 'quotedPostOnX'), original('1000000000000000000000001')]
    ] as const) {
      const link = getCopy(page, id).getByRole('link', { exact: true, name })
      await expect(link).toHaveAttribute('href', href)
      await expect(link).toHaveAttribute('target', '_blank')
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      await expect(link).toHaveAccessibleDescription(t(locale, 'opensInNewTab'))
    }

    const names = await main.getByRole('link', { name: t(locale, 'openOnX') }).allTextContents()
    expect(names).toHaveLength(Object.values(YEARS).reduce((sum, count) => sum + count, 0) - 1)
    expect(new Set(names).size).toBe(names.length)

    // A space reserved for each picture keeps the text in place while they load.
    const getHeight = () => main.evaluate(element => element.scrollHeight)
    const heightBefore = await getHeight()
    await loadPictures(main)
    expect(await getHeight()).toBe(heightBefore)
    await expect(getCopy(page, COPIES.picture).getByRole('img')).toHaveAccessibleName(
      'Two pale mountains below a white sun'
    )
    await expect(main.locator('img:not([alt]), img[alt=""]')).toHaveCount(0)

    expect(otherSites).toEqual([])
  })

  test(`switch between all posts and blog posts by keyboard (${locale}) › should mark one current link per group`, async ({
    isMobile,
    page
  }) => {
    await page.goto(posts)
    const views = page.getByRole('navigation', { name: t(locale, 'postsToShow') })
    const all = views.getByRole('link', { exact: true, name: t(locale, 'all') })
    const blog = views.getByRole('link', { exact: true, name: t(locale, 'blogPosts') })

    await expect(views.locator('[aria-current]')).toHaveCount(1)
    await expect(all).toHaveAttribute('aria-current', 'page')
    await all.focus()
    await page.keyboard.press('Tab')
    await expect(blog).toBeFocused()
    await expect(blog).not.toHaveCSS('outline-style', 'none')
    await page.keyboard.press('Enter')

    await expect(page).toHaveURL(new RegExp(`${posts}blog/$`))
    await expect(page).toHaveTitle(`${t(locale, 'blogPosts')} – ${t(locale, 'fullName')}`)
    await expect(views.locator('[aria-current]')).toHaveCount(1)
    await expect(blog).toHaveAttribute('aria-current', 'page')
    await expect(page.getByRole('main').getByRole('list', { name: '2020' }).getByRole('listitem')).toHaveCount(1)

    const controls = await getHeaderControls(page, isMobile)
    const menu = controls.getByRole('navigation', { name: t(locale, 'mainNavigation') })
    await expect(menu.locator('[aria-current]')).toHaveText([t(locale, 'posts')])
    if (isMobile) await page.keyboard.press('Escape')

    await all.click()
    await expect(page).toHaveURL(new RegExp(`${posts}$`))
  })

  test(`follow the date of a copy (${locale}) › should show that copy on the page of its year`, async ({ page }) => {
    // The site scrolls smoothly, and a press during the scroll would store a position far above the copy.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(posts)
    const date = getCopy(page, COPIES.quote).getByRole('link', { name: t(locale, 'linkToThisPost') })
    await date.focus()
    await page.keyboard.press('Enter')

    const target = page.locator(':target')
    await expect(page).toHaveURL(new RegExp(`${posts}2019/#x-${COPIES.quote}$`))
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${t(locale, 'posts')} 2019`)
    await expect(target).toBeInViewport()
    await expect(
      page.getByRole('navigation', { name: t(locale, 'postsToShow') }).locator('[aria-current]')
    ).toHaveCount(0)

    await page.goBack()
    await expect(page).toHaveURL(new RegExp(`${posts}$`))
    await expect(date).toBeInViewport()

    // This copy stands below several pictures.
    await page.goto(`${posts}2020/#x-1000000000000000000000004`)
    await expect(target).toBeInViewport()
    await page.reload()
    await expect(target).toBeInViewport()
    await target.getByRole('img').first().scrollIntoViewIfNeeded()
    await expect(target.getByRole('link', { name: t(locale, 'openOnX') })).toHaveAttribute('href', /0004$/)
  })

  test(`follow the links to the years (${locale}) › should find every post once`, async ({ page, request }) => {
    await page.goto(posts)
    const years = page.getByRole('list', { name: t(locale, 'postsByYear') }).getByRole('link')
    await expect(years).toHaveText(['2020', '2019'])
    await expect(years.and(page.locator('[aria-current]'))).toHaveCount(0)

    for (const [index, [year, count]] of Object.entries(YEARS).toReversed().entries()) {
      await years.nth(index).click()
      await expect(page).toHaveURL(new RegExp(`${posts}${year}/$`))
      const list = page.getByRole('list', { name: `${t(locale, 'posts')} ${year}` })
      await expect(list.getByRole('listitem')).toHaveCount(count)
      const open = years.and(page.locator('[aria-current="page"]'))
      await expect(open).toHaveText([year])
      await expect(open.getByText(year)).toHaveCSS('text-decoration-line', 'none')
    }

    const sitemap = await (await request.get('/sitemap-0.xml')).text()
    const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url!).pathname)
    expect(paths.filter(path => path.startsWith(posts)).toSorted()).toEqual(
      ['', '2019/', '2020/', 'blog/', 'content-test/'].map(path => posts + path)
    )
  })
}

test.describe('Posts without scripts', () => {
  test.use({ javaScriptEnabled: false })

  for (const locale of supportedLocales) {
    test(`use the switch, the years and the date of a copy (${locale}) › should reach every view`, async ({ page }) => {
      const posts = `/${locale}/posts/`
      await page.goto(posts)
      const main = page.getByRole('main')
      await main.getByRole('link', { exact: true, name: t(locale, 'blogPosts') }).click()
      await expect(page).toHaveURL(new RegExp(`${posts}blog/$`))
      await main.getByRole('link', { exact: true, name: t(locale, 'all') }).click()
      await main.getByRole('link', { exact: true, name: '2019' }).click()
      await expect(page).toHaveURL(new RegExp(`${posts}2019/$`))

      await page.goto(posts)
      await getCopy(page, COPIES.video)
        .getByRole('link', { name: t(locale, 'linkToThisPost') })
        .click()
      await expect(page).toHaveURL(new RegExp(`${posts}2020/#x-${COPIES.video}$`))
      await expect(page.locator(':target')).toBeInViewport()
    })
  }
})
