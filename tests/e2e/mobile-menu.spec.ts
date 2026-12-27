import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import type { Locale } from '@/app/i18n'

import { supportedLocales, t } from '@/app/i18n'
import { en } from '@/app/i18n/locales/en'

import { getBrokenWords } from './utils/getBrokenWords'
import { getMenuButton } from './utils/getHeaderControls'
import { setBrowserFontSize } from './utils/setBrowserFontSize'

const PATH = '/en/resume/'

const PHONE_SIZES = [
  { height: 640, width: 320 },
  { height: 727, width: 393 },
  { height: 360, width: 700 },
  { height: 900, width: 767 }
]

/** Chrome's normal, "Large" and "Very large" font sizes. */
const FONT_SIZES = [16, 20, 24]

const openMenu = async (page: Page) => {
  await getMenuButton(page).click()
  await expect(page.getByRole('dialog')).toBeVisible()
}

/** Opens the menu and expects its Close button in the place of the Menu button. */
const expectCloseInPlaceOfMenu = async (page: Page, locale: Locale, details: string) => {
  const menuButton = (await getMenuButton(page).boundingBox())!
  await openMenu(page)
  const closeButton = (await page.getByRole('button', { name: t(locale, 'close') }).boundingBox())!

  // The labels differ in length, so only the left edge may move.
  const shift = {
    height: closeButton.height - menuButton.height,
    right: closeButton.x + closeButton.width - menuButton.x - menuButton.width,
    top: closeButton.y - menuButton.y
  }
  const message = `${details}: ${JSON.stringify(shift)}`
  for (const value of Object.values(shift)) expect(Math.abs(value), message).toBeLessThanOrEqual(0.5)
}

const expectMenuClosed = async (page: Page) => {
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('dialog')).toHaveJSProperty('open', false)
}

const getScrollAfterWheel = async (page: Page) => {
  await page.evaluate(() => window.scrollTo({ behavior: 'instant', top: 0 }))
  await page.mouse.move(100, 300)
  await page.mouse.wheel(0, 400)
  // A blocked wheel fires no event, so give an unblocked one time to scroll.
  await page.waitForTimeout(300)

  return page.evaluate(() => window.scrollY)
}

const getFocusPlace = (page: Page) =>
  page.evaluate(() => {
    const { activeElement } = document
    if (!activeElement || activeElement === document.body) return 'browser'

    return activeElement.closest('dialog') ? 'menu' : 'page'
  })

test.describe('Mobile menu', () => {
  test.skip(({ isMobile }) => !isMobile, 'The menu exists only at phone width')

  for (const locale of supportedLocales) {
    test(`open the menu (${locale}) › should show a named dialog tied to its button`, async ({ page }) => {
      await page.goto(`/${locale}/resume/`)
      const button = getMenuButton(page)
      await expect(button).toHaveAttribute('aria-expanded', 'false')

      await openMenu(page)

      const menu = page.getByRole('dialog', { name: t(locale, 'siteMenu') })
      await expect(menu).toBeVisible()
      await expect(menu.getByRole('button', { name: t(locale, 'close') })).toBeFocused()
      await expect(menu.locator('button'), 'The site closes the menu from any button in it').toHaveCount(1)
      await expect(page.locator('[data-menu-trigger]')).toHaveAttribute('aria-expanded', 'true')
      await expect(page.locator('[data-menu-trigger]')).toHaveAttribute(
        'aria-controls',
        (await menu.getAttribute('id'))!
      )
    })
  }

  for (const locale of supportedLocales) {
    test(`open the menu on a page that fits any phone and font size (${locale}) › should show Close where Menu was`, async ({
      page
    }) => {
      await page.goto(`/${locale}/resume/`)
      // On a phone, a page that scrolls sideways also widens the open menu, and Close moves right by the same distance.
      // With the largest font, some of this page's text is too wide for the smallest phone.
      await page.getByRole('main').evaluate(main => main.replaceChildren())

      for (const fontSize of FONT_SIZES) {
        await page.evaluate(value => document.documentElement.style.setProperty('font-size', `${value}px`), fontSize)

        for (const size of PHONE_SIZES) {
          await page.setViewportSize(size)
          await expectCloseInPlaceOfMenu(page, locale, `${fontSize}px font, ${size.width}x${size.height}`)

          await page.keyboard.press('Escape')
          await expectMenuClosed(page)
        }
      }
    })
  }

  for (const locale of supportedLocales) {
    test(`open the menu with a large browser font (${locale}) › should keep the theme labels whole`, async ({
      page
    }) => {
      for (const { fontSize, widths } of [
        { fontSize: 16, widths: [320, 360] },
        { fontSize: 20, widths: [320, 360, 393] },
        { fontSize: 24, widths: [360, 393, 430] }
      ]) {
        await setBrowserFontSize(page, fontSize)
        await page.goto(`/${locale}/resume/`)
        await page.evaluate(() => document.fonts.ready)

        for (const width of widths) {
          await page.setViewportSize({ height: 727, width })
          await openMenu(page)
          const labels = page.getByRole('dialog').getByRole('group')
          expect(await getBrokenWords(labels), `${fontSize}px font, ${width}px`).toEqual([])
          await page.keyboard.press('Escape')
          await expectMenuClosed(page)
        }
      }
    })
  }

  test('open the menu in a window with a classic scrollbar › should show Close where Menu was', async ({
    playwright
  }) => {
    // Playwright starts Chromium without scrollbars, and a phone's scrollbar takes no space.
    const browser = await playwright.chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] })

    try {
      const page = await browser.newPage({ isMobile: false, viewport: { height: 900, width: 767 } })
      await page.goto(PATH)
      const scrollbar = await page.evaluate(() => window.innerWidth - document.documentElement.clientWidth)
      expect(scrollbar, 'The page needs a scrollbar that takes space').toBeGreaterThan(0)

      await expectCloseInPlaceOfMenu(page, 'en', `${scrollbar}px scrollbar`)

      await page.keyboard.press('Escape')
      await expectMenuClosed(page)
      await expect(page.locator('html'), 'A short page would keep an empty strip').toHaveCSS('scrollbar-gutter', 'auto')
    } finally {
      await browser.close()
    }
  })

  test('open and close the menu by key and then by tap › should show the focus ring only after a key', async ({
    page
  }) => {
    await page.goto(PATH)
    const menu = getMenuButton(page)
    const close = page.getByRole('button', { name: en.close })

    // Safari shows the ring after any tap, but Chromium only after a tap that follows a key press.
    for (const { act, hasRing } of [
      { act: (button: Locator) => button.press('Enter'), hasRing: true },
      { act: (button: Locator) => button.click(), hasRing: false }
    ]) {
      for (const [pressed, focused] of [
        [menu, close],
        [close, menu]
      ] as const) {
        await act(pressed)
        await expect(focused).toBeFocused()
        expect(await focused.evaluate(button => button.matches(':focus-visible'))).toBe(hasRing)
      }
    }
  })

  for (const key of ['Tab', 'Shift+Tab']) {
    test(`press ${key} through the open menu › should never focus the page behind it`, async ({ page }) => {
      await page.goto(PATH)
      await openMenu(page)
      const stops = await page.getByRole('dialog').locator('a, button, input:checked').count()

      const places: string[] = []
      for (let i = 0; i < stops * 3; i += 1) {
        await page.keyboard.press(key)
        places.push(await getFocusPlace(page))
      }

      expect(places).not.toContain('page')
      // Focus may leave for the browser's own controls, and has to come back to the menu afterwards.
      expect(places.filter(place => place === 'menu').length).toBeGreaterThan(stops)
    })
  }

  test('use the page behind the open menu › should be blocked until the menu closes', async ({ page }) => {
    await page.goto(PATH)
    const download = page.getByRole('main').getByText(en.download)
    const probe = () =>
      download.evaluate(element => {
        const link = element.closest('a')!
        const { height, width, x, y } = link.getBoundingClientRect()
        const isHit = link.contains(document.elementFromPoint(x + width / 2, y + height / 2))
        const before = document.activeElement as HTMLElement
        link.focus({ preventScroll: true })
        const isFocused = document.activeElement === link
        before.focus({ preventScroll: true })

        return { isFocused, isHit }
      })
    await download.scrollIntoViewIfNeeded()
    expect(await probe()).toEqual({ isFocused: true, isHit: true })

    await openMenu(page)
    expect(await probe()).toEqual({ isFocused: false, isHit: false })
    await page.keyboard.press('Escape')
    await expectMenuClosed(page)
    await download.scrollIntoViewIfNeeded()
    expect(await probe()).toEqual({ isFocused: true, isHit: true })

    await openMenu(page)
    expect(await getScrollAfterWheel(page)).toBe(0)
    await page.keyboard.press('Escape')
    await expectMenuClosed(page)
    expect(await getScrollAfterWheel(page)).toBeGreaterThan(0)
  })

  for (const way of ['Escape', 'Close'] as const) {
    test(`dismiss the menu with ${way} › should return focus to its button and open again`, async ({ page }) => {
      await page.goto(PATH)

      for (let i = 0; i < 2; i += 1) {
        await openMenu(page)
        if (way === 'Escape') await page.keyboard.press('Escape')
        else await page.getByRole('button', { name: en.close }).click()

        await expectMenuClosed(page)
        await expect(getMenuButton(page)).toBeFocused()
        await expect(getMenuButton(page)).toHaveAttribute('aria-expanded', 'false')
      }
    })
  }

  test('open and close the menu with its button half out of view › should not move the page', async ({ page }) => {
    await page.goto(PATH)
    await page.evaluate(() => {
      window.scrollTo({ behavior: 'instant', top: 25 })
      document.documentElement.style.scrollBehavior = 'auto'
    })

    // Safari does not focus a tapped button, and neither does this click.
    await getMenuButton(page).evaluate((button: HTMLButtonElement) => button.click())
    await expect(page.getByRole('dialog')).toBeVisible()
    expect(await page.evaluate(() => window.scrollY)).toBe(25)

    await page.keyboard.press('Escape')
    await expectMenuClosed(page)
    await expect(getMenuButton(page)).toBeFocused()
    expect(await page.evaluate(() => window.scrollY)).toBe(25)
  })

  test('hold Enter on Menu and then on Close › should open and close the menu once', async ({ page }) => {
    await page.goto(PATH)
    await getMenuButton(page).focus()

    for (const isOpen of [true, false]) {
      // Playwright repeats a key that is already down, like a keyboard does.
      for (let i = 0; i < 4; i += 1) {
        await page.keyboard.down('Enter')
        await expect(page.locator('dialog')).toHaveJSProperty('open', isOpen)
      }
      await page.keyboard.up('Enter')
    }
  })

  test('follow links from the menu › should release the page before each swap and stay usable', async ({ page }) => {
    // The swap replaces the whole document, so only the moment before it can show that the old page was released.
    await page.addInitScript(() => {
      const releases: unknown[] = []
      Object.assign(window, { __releases: releases })
      document.addEventListener('astro:before-swap', event => {
        const { swap } = event
        event.swap = () => {
          releases.push([
            document.querySelector('dialog')!.open,
            window.getComputedStyle(document.documentElement).overflowY
          ])
          swap()
        }
      })
    })
    await page.goto(PATH)

    for (const id of ['notes', 'bookshelf', 'resume'] as const) {
      await openMenu(page)
      await page.getByRole('dialog').getByRole('link', { exact: true, name: en[id] }).click()
      await expect(page).toHaveURL(new RegExp(`/en/${id}/?$`))
      await expectMenuClosed(page)
    }

    expect(await page.evaluate(() => (window as unknown as { __releases: unknown }).__releases)).toEqual(
      Array.from({ length: 3 }, () => [false, 'visible'])
    )
    expect(await getScrollAfterWheel(page)).toBeGreaterThan(0)
    await openMenu(page)
    await page.keyboard.press('Escape')
    await expectMenuClosed(page)
    await page.keyboard.press('Tab')
    expect(await getFocusPlace(page)).toBe('page')
  })

  test('go back with the menu open › should show the previous page with the menu closed', async ({ page }) => {
    await page.goto('/en/notes/')
    await openMenu(page)
    await page.getByRole('dialog').getByRole('link', { name: en.resume }).click()
    await expect(page).toHaveURL(/\/en\/resume\/?$/)

    await openMenu(page)
    await page.goBack()

    await expect(page).toHaveURL(/\/en\/notes\/?$/)
    await expectMenuClosed(page)
    await expect(page.locator('html')).toHaveCSS('overflow-y', 'visible')
    await openMenu(page)
  })

  test('widen the window with the menu open › should close it and keep it closed after narrowing', async ({ page }) => {
    await page.goto(PATH)
    const phone = page.viewportSize()!
    await openMenu(page)

    await page.setViewportSize({ height: 800, width: 768 })
    await expectMenuClosed(page)
    await expect(page.getByRole('banner').getByRole('link', { name: en.notes })).toBeVisible()
    expect(await getScrollAfterWheel(page)).toBeGreaterThan(0)

    await page.setViewportSize(phone)
    await expectMenuClosed(page)
    await openMenu(page)
  })

  for (const locale of supportedLocales) {
    for (const { focused, next, path } of [
      { focused: 'resume', next: 'notes', path: 'resume' },
      { focused: 'home', next: 'resume', path: 'notes/content-test' }
    ] as const) {
      test(`widen the window with the menu open on /${locale}/${path}/ › should continue in the desktop row`, async ({
        page
      }) => {
        await page.goto(`/${locale}/${path}/`)
        await openMenu(page)

        await page.setViewportSize({ height: 800, width: 768 })
        await expectMenuClosed(page)

        const navigation = page.getByRole('banner').getByRole('navigation')
        await expect(navigation.getByRole('link', { exact: true, name: t(locale, focused) })).toBeFocused()
        await page.keyboard.press('Tab')
        await expect(navigation.getByRole('link', { exact: true, name: t(locale, next) })).toBeFocused()
      })
    }
  }
})
