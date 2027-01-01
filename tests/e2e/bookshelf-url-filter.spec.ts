import type { ConsoleMessage, Locator, Page } from '@playwright/test'

import { expect, test as base } from '@playwright/test'
import { setTimeout as delay } from 'node:timers/promises'

import { supportedLocales, t } from '@/app/i18n'
import { en } from '@/app/i18n/locales/en'

import { getHeaderControls } from './utils/getHeaderControls'
import { repeatBooks } from './utils/repeatBooks'
import { serveFirstPart } from './utils/serveFirstPart'

const SHELF = '/en/bookshelf/'

type Fixtures = {
  consoleErrors: string[]
  selectors: {
    allButton: Locator
    fictionButton: Locator
    html: Locator
    nonFictionButton: Locator
    visibleFiction: Locator
    visibleNonFiction: Locator
  }
}

const test = base.extend<Fixtures>({
  consoleErrors: async ({ page }, use) => {
    const errors: string[] = []
    page.on('console', (msg: ConsoleMessage) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    page.on('pageerror', error => errors.push(error.message))
    await use(errors)
  },
  selectors: async ({ page }, use) => {
    await use({
      allButton: page.locator('[data-filter="all"]'),
      fictionButton: page.locator('[data-filter="fiction"]'),
      html: page.locator('html'),
      nonFictionButton: page.locator('[data-filter="non-fiction"]'),
      visibleFiction: page.locator('[data-type="fiction"]:visible'),
      visibleNonFiction: page.locator('[data-type="non-fiction"]:visible')
    })
  }
})

test.describe('Bookshelf URL filter', () => {
  // URL → view (hydrate on load)
  test('?type=fiction shows only fiction with Fiction pressed and no console error', async ({
    consoleErrors,
    page,
    selectors
  }) => {
    const { fictionButton, html, visibleFiction, visibleNonFiction } = selectors

    await page.goto('/en/bookshelf?type=fiction')

    await expect(html).toHaveAttribute('data-type-filter', 'fiction')
    await expect(fictionButton).toHaveAttribute('aria-pressed', 'true')
    await expect(visibleNonFiction).toHaveCount(0)
    expect(await visibleFiction.count()).toBeGreaterThan(0)
    expect(consoleErrors).toEqual([])
  })

  test('?type=non-fiction shows only non-fiction with Non-fiction pressed', async ({
    consoleErrors,
    page,
    selectors
  }) => {
    const { html, nonFictionButton, visibleFiction, visibleNonFiction } = selectors

    await page.goto('/en/bookshelf?type=non-fiction')

    await expect(html).toHaveAttribute('data-type-filter', 'non-fiction')
    await expect(nonFictionButton).toHaveAttribute('aria-pressed', 'true')
    await expect(visibleFiction).toHaveCount(0)
    expect(await visibleNonFiction.count()).toBeGreaterThan(0)
    expect(consoleErrors).toEqual([])
  })

  // No param, ?type=all, and unknown values all resolve to the "All" view.
  for (const query of ['', '?type=all', '?type=banana']) {
    test(`"${query || 'no param'}" shows all books with All pressed`, async ({ consoleErrors, page, selectors }) => {
      const { allButton, html, visibleFiction, visibleNonFiction } = selectors

      await page.goto(`/en/bookshelf${query}`)

      await expect(html).not.toHaveAttribute('data-type-filter')
      await expect(allButton).toHaveAttribute('aria-pressed', 'true')
      expect(await visibleFiction.count()).toBeGreaterThan(0)
      expect(await visibleNonFiction.count()).toBeGreaterThan(0)
      expect(consoleErrors).toEqual([])
    })
  }

  // View → URL (write on click)
  test('clicking filters writes the URL via replaceState and All clears the param', async ({ page, selectors }) => {
    const { allButton, fictionButton, html, nonFictionButton, visibleNonFiction } = selectors

    await page.goto('/en/')
    await page.goto('/en/bookshelf')
    const historyLengthBefore = await page.evaluate(() => window.history.length)

    await fictionButton.click()
    await expect(page).toHaveURL(/\/en\/bookshelf\/?\?type=fiction$/)
    await expect(fictionButton).toHaveAttribute('aria-pressed', 'true')
    await expect(visibleNonFiction).toHaveCount(0)

    await nonFictionButton.click()
    await expect(page).toHaveURL(/\/en\/bookshelf\/?\?type=non-fiction$/)

    await allButton.click()
    await expect(page).toHaveURL(/\/en\/bookshelf\/?$/)
    await expect(html).not.toHaveAttribute('data-type-filter')

    // replaceState, not pushState: no per-toggle history entries.
    expect(await page.evaluate(() => window.history.length)).toBe(historyLengthBefore)

    // Back leaves the bookshelf rather than stepping through filter states.
    await page.goBack()
    await expect(page).toHaveURL(/\/en\/?$/)
  })

  // Share round-trip + history restore on a full Back navigation.
  test('a shared filtered link reopens filtered, and Back restores it', async ({ page, selectors }) => {
    const { html, nonFictionButton, visibleFiction } = selectors

    await page.goto('/en/bookshelf?type=non-fiction')
    await expect(nonFictionButton).toHaveAttribute('aria-pressed', 'true')
    await expect(visibleFiction).toHaveCount(0)

    await page.goto('/en/')
    await page.goBack()

    await expect(page).toHaveURL(/\/en\/bookshelf\/?\?type=non-fiction$/)
    await expect(html).toHaveAttribute('data-type-filter', 'non-fiction')
    await expect(nonFictionButton).toHaveAttribute('aria-pressed', 'true')
    await expect(visibleFiction).toHaveCount(0)
  })

  // ClientRouter view-transition nav away, then Back → astro:after-swap re-syncs.
  test('Back after a ClientRouter navigation restores the filtered view', async ({ isMobile, page, selectors }) => {
    const { html, nonFictionButton, visibleFiction } = selectors

    await page.goto('/en/bookshelf')
    await nonFictionButton.click()
    await expect(page).toHaveURL(/\?type=non-fiction$/)

    const controls = await getHeaderControls(page, isMobile)
    await controls.getByRole('link', { name: en.resume }).click()
    await expect(page).toHaveURL(/\/en\/resume\/?$/)

    await page.goBack()

    await expect(page).toHaveURL(/\/en\/bookshelf\/?\?type=non-fiction$/)
    await expect(html).toHaveAttribute('data-type-filter', 'non-fiction')
    await expect(nonFictionButton).toHaveAttribute('aria-pressed', 'true')
    await expect(visibleFiction).toHaveCount(0)
  })
})

const serveLongList = async (page: Page, wait = 0) => {
  let count = 0
  await page.route(/\/en\/bookshelf\/?(\?.*)?$/, async route => {
    const response = await route.fetch()
    const body = repeatBooks(await response.text())
    count++
    await delay(wait)
    await route.fulfill({ body, response })
  })

  return () => count
}

const getVisibleTypes = (page: Page) =>
  page
    .locator('[data-type]:visible')
    .evaluateAll(books => [...new Set(books.map(book => (book as HTMLElement).dataset.type))])

const getPressed = (page: Page) =>
  page
    .locator('[data-filter][aria-pressed="true"]')
    .evaluateAll(buttons => buttons.map(button => (button as HTMLElement).dataset.filter))

const waitForTwoFrames = (page: Page) =>
  page.evaluate(async () => {
    for (let frame = 0; frame < 2; frame++) await new Promise(window.requestAnimationFrame)
  })

/** Scrolls to a book far down in the list, so that a wrong place on Back cannot go unnoticed. */
const scrollToBook = async (page: Page, position: number) => {
  const book = page.locator('[data-index]:visible').nth(position)
  const index = await book.getAttribute('data-index')
  await book.evaluate(element => {
    const { top } = element.getBoundingClientRect()
    window.scrollTo({ behavior: 'instant', top: top + window.scrollY - 200 })
  })
  // The `scroll` event, from which the router can take the place, comes with the next frame.
  await waitForTwoFrames(page)
  const { scrollY, top } = await book.evaluate(element => ({
    scrollY: window.scrollY,
    top: element.getBoundingClientRect().top
  }))
  expect(scrollY).toBeGreaterThan(1000)
  // Covers that load meanwhile can move the book a little.
  expect(Math.abs(top - 200)).toBeLessThan(5)

  return page.locator(`[data-index="${index}"]`)
}

const expectAtSamePlace = async (book: Locator) => {
  await expect(book).toBeVisible()
  await expect
    .poll(async () => Math.abs((await book.evaluate(element => element.getBoundingClientRect().top)) - 200))
    .toBeLessThan(20)
  // The router has to know this place before the next Back or Forward, as in `scrollToBook`.
  await waitForTwoFrames(book.page())
}

/** Waits for the new page, because the book can already be at the same place in the old list. */
const moveBetweenLists = async (page: Page, move: 'goBack' | 'goForward') => {
  await page.evaluate(() => document.body.toggleAttribute('data-old', true))
  await page[move]()
  await expect(page.locator('body')).not.toHaveAttribute('data-old')
}

/** Follows a link of the header without the scroll to the top that a real click on it needs. */
const followHeaderLink = async (page: Page, name: 'bookshelf' | 'posts') => {
  await page
    .locator(`header a[href*="/${name}"]`)
    .first()
    .evaluate(link => (link as HTMLElement).click())
  await page.waitForURL(new RegExp(`/en/${name}/?$`))
}

test.describe('Back to a filtered bookshelf', () => {
  test('Back and Forward between pages › should return to the same book and filter', async ({ page }) => {
    await serveLongList(page)
    await page.goto(SHELF)
    await page.locator('[data-filter="non-fiction"]').click()
    const book = await scrollToBook(page, 12)
    await page.evaluate(() => Object.assign(window, { isSameDocument: true }))

    await followHeaderLink(page, 'posts')
    await page.goBack()
    await expectAtSamePlace(book)
    expect(await getPressed(page)).toEqual(['non-fiction'])
    expect(await getVisibleTypes(page)).toEqual(['non-fiction'])

    await page.goForward()
    await expect(page.locator('html')).not.toHaveAttribute('data-type-filter')
    await page.goBack()
    await expectAtSamePlace(book)
    expect(await page.evaluate(() => 'isSameDocument' in window)).toBe(true)
  })

  test('Back from a page that was reloaded › should return to the same book', async ({ page }) => {
    await serveLongList(page)
    await page.goto(`${SHELF}?type=non-fiction`)
    const book = await scrollToBook(page, 12)
    await followHeaderLink(page, 'posts')
    await page.reload()
    await page.evaluate(() => Object.assign(window, { isSameDocument: true }))

    await page.goBack()

    await expectAtSamePlace(book)
    expect(await getPressed(page)).toEqual(['non-fiction'])
    expect(await page.evaluate(() => 'isSameDocument' in window)).toBe(true)
  })

  test('Back that loads the page again on a slow connection › should return to the same book', async ({ page }) => {
    const getRequestCount = await serveLongList(page, 500)
    await page.goto(`${SHELF}?type=non-fiction`)
    const book = await scrollToBook(page, 12)
    await page.goto('/en/posts/')
    const countBefore = getRequestCount()

    await page.goBack()

    await expectAtSamePlace(book)
    expect(await getPressed(page)).toEqual(['non-fiction'])
    expect(getRequestCount()).toBe(countBefore + 1)
  })

  for (const api of ['Navigation API', 'History API']) {
    test(`Back and Forward between two filters (${api}) › should show the filter and the book of each entry`, async ({
      page
    }) => {
      // Safari before 26.2 and Firefox before 147 have only the History API.
      if (api === 'History API') await page.addInitScript(() => Reflect.deleteProperty(window, 'navigation'))
      await serveLongList(page)
      await page.goto(`${SHELF}?type=non-fiction`)
      const nonFiction = await scrollToBook(page, 12)
      await followHeaderLink(page, 'bookshelf')
      expect(await getPressed(page)).toEqual(['all'])
      await page.locator('[data-filter="fiction"]').click()
      const fiction = await scrollToBook(page, 25)

      await moveBetweenLists(page, 'goBack')
      await expectAtSamePlace(nonFiction)
      expect(await getPressed(page)).toEqual(['non-fiction'])
      expect(await getVisibleTypes(page)).toEqual(['non-fiction'])

      await moveBetweenLists(page, 'goForward')
      await expectAtSamePlace(fiction)
      expect(await getPressed(page)).toEqual(['fiction'])
      expect(await getVisibleTypes(page)).toEqual(['fiction'])

      await moveBetweenLists(page, 'goBack')
      await expectAtSamePlace(nonFiction)
    })
  }

  test('use the old list while Back loads another page › should change neither page', async ({ page }) => {
    await page.goto('/en/posts/')
    await followHeaderLink(page, 'bookshelf')
    await page.locator('[data-filter="fiction"]').click()

    let release = () => {}
    const isReleased = new Promise<void>(resolve => {
      release = resolve
    })
    await page.route(/\/en\/posts\/?$/, async route => {
      await isReleased
      await route.continue()
    })
    await page.evaluate(() => window.history.back())
    await expect(page).toHaveURL(/\/en\/posts\/?$/)
    await page.locator('[data-filter="non-fiction"]').click()
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow')))

    await expect(page).toHaveURL(/\/en\/posts\/?$/)
    expect(await getPressed(page)).toEqual(['fiction'])
    expect(await getVisibleTypes(page)).toEqual(['fiction'])

    release()
    await expect(page.getByRole('heading', { level: 1 })).toContainText(en.posts)
    await expect(page).toHaveURL(/\/en\/posts\/?$/)
    await expect(page.locator('html')).not.toHaveAttribute('data-type-filter')
  })
})

test.describe('Bookshelf filter buttons', () => {
  for (const locale of supportedLocales) {
    test(`choose a type by mouse and keyboard (${locale}) › should always keep one button on`, async ({ page }) => {
      await page.goto(`/${locale}/bookshelf/`)
      const group = page.getByRole('group', { name: t(locale, 'bookType') })
      const all = group.getByRole('button', { exact: true, name: `${t(locale, 'all')} 6` })
      const fiction = group.getByRole('button', { exact: true, name: `${t(locale, 'fiction')} 4` })
      const nonFiction = group.getByRole('button', { exact: true, name: `${t(locale, 'nonFiction')} 2` })
      const skipped = page.getByRole('listitem').filter({ hasText: t(locale, 'skipped') })
      const reading = page.getByRole('list', { name: t(locale, 'currentlyReading') })

      await fiction.getByText('4').click()
      await expect(page).toHaveURL(/\?type=fiction$/)
      await expect(skipped).toBeVisible()
      await expect(page.locator('[data-type]:visible')).toHaveCount(4)
      await expect(page.getByRole('heading', { name: '2024' })).toContainText('(2)')
      // A press on the button that is on changes nothing, so it shows the arrow instead of the hand.
      await expect(fiction).toHaveCSS('cursor', 'default')
      await expect(all).toHaveCSS('cursor', 'pointer')

      await fiction.press('Enter')
      await fiction.press('Space')
      await expect(page).toHaveURL(/\?type=fiction$/)
      expect(await getPressed(page)).toEqual(['fiction'])

      await nonFiction.press('Enter')
      expect(await getPressed(page)).toEqual(['non-fiction'])
      expect(await getVisibleTypes(page)).toEqual(['non-fiction'])
      await expect(page.locator('[data-type]:visible')).toHaveCount(2)
      await expect(reading).toBeHidden()

      await all.press('Space')
      expect(await getPressed(page)).toEqual(['all'])
      await expect(reading).toBeVisible()
      await expect(page.locator('[data-type]:visible')).toHaveCount(6)
    })
  }

  test('choose a type in an address with other fields › should keep them as they are', async ({ page }) => {
    await page.goto(`${SHELF}?from=A%20B~&type=fiction&k=2&q=a?b&k=3#top`)
    const before = await page.evaluate(() => [window.history.length, JSON.stringify(window.history.state)])
    const getAddress = () => page.evaluate(() => window.location.search + window.location.hash)

    await page.locator('[data-filter="non-fiction"]').click()
    expect(await getAddress()).toBe('?from=A%20B~&k=2&q=a?b&k=3&type=non-fiction#top')
    await page.locator('[data-filter="all"]').click()
    expect(await getAddress()).toBe('?from=A%20B~&k=2&q=a?b&k=3#top')
    expect(await page.evaluate(() => [window.history.length, JSON.stringify(window.history.state)])).toEqual(before)
  })

  test('open a shared link while the list still loads › should never show another type', async ({ page, request }) => {
    const html = repeatBooks(await (await request.get(SHELF)).text())
    const { finish, stop, url } = await serveFirstPart(html, 'data-index="20"', { path: SHELF, request })
    await page.addInitScript(() => {
      const seen = new Set<string>()
      Object.assign(window, { seen })
      const look = () => {
        const types = [...document.querySelectorAll<HTMLElement>('[data-type]')]
          .filter(book => book.checkVisibility())
          .map(book => book.dataset.type!)
        const pressed = [...document.querySelectorAll<HTMLElement>('[data-filter][aria-pressed="true"]')]
        // The browser can paint the buttons before their script runs, but no book comes before it.
        if (types.length > 0) {
          for (const type of types) seen.add(type)
          for (const button of pressed) seen.add(`${button.dataset.filter} is on`)
        }
        window.requestAnimationFrame(look)
      }
      window.requestAnimationFrame(look)
    })
    const takeSeen = async () => {
      // The state on screen now has to be among the frames.
      await waitForTwoFrames(page)
      return page.evaluate(() => {
        const { seen } = window as unknown as { seen: Set<string> }
        const types = [...seen].sort()
        seen.clear()
        return types
      })
    }

    try {
      await page.goto(`${url}?type=non-fiction`, { waitUntil: 'commit' })
      await expect(page.locator('[data-type="non-fiction"]:visible').nth(3)).toBeVisible()
      expect(await takeSeen()).toEqual(['non-fiction', 'non-fiction is on'])

      await page.locator('[data-filter="fiction"]').click()
      expect(await getVisibleTypes(page)).toEqual(['fiction'])
      await takeSeen()
      finish()
      await expect(page.locator('[data-index]')).toHaveCount(60)
      await expect(page.locator('[data-index="59"]')).toBeHidden()
      await expect(page.locator('[data-index="58"]')).toBeVisible()
      expect(await takeSeen()).toEqual(['fiction', 'fiction is on'])
    } finally {
      stop()
    }
  })
})

test.describe('Bookshelf without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('open a shared link › should show every book and unavailable buttons', async ({ page }) => {
    await page.goto(`${SHELF}?type=fiction`)

    await expect(page.locator('[data-type]:visible')).toHaveCount(6)
    for (const button of await page.locator('[data-filter]').all()) await expect(button).toBeDisabled()
    await expect(page.locator('[data-filter][aria-pressed="true"]')).toHaveText(`${en.all} 6`)
  })
})
