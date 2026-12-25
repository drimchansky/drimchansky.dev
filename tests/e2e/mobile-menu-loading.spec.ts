import type { Page, Route } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { en } from '@/app/i18n/locales/en'

import { getMenuButton } from './utils/getHeaderControls'

const PATH = '/en/resume/'

/** Reads the menu's script URL from the served page, because its file name changes with every build. */
const getMenuScriptPath = async (page: Page) => {
  const html = await (await page.request.get(PATH)).text()
  const url = /<astro-island[^>]*component-url="([^"]+)"/.exec(html)?.[1]
  expect(url).toBeTruthy()

  return url!
}

const holdMenuScript = async (page: Page) => {
  const path = await getMenuScriptPath(page)
  const held: Route[] = []
  let isHolding = true
  await page.route(
    url => url.pathname === path,
    async route => {
      if (isHolding) held.push(route)
      else await route.continue()
    }
  )

  return {
    isHeld: () => expect.poll(() => held.length).toBeGreaterThan(0),
    release: async () => {
      isHolding = false
      await Promise.all(held.map(route => route.continue()))
    }
  }
}

const countOpenings = async (page: Page) => {
  await page.addInitScript(() => {
    const openings: boolean[] = []
    Object.assign(window, { __openings: openings })
    new MutationObserver(mutations => {
      for (const { target } of mutations) if ((target as HTMLDialogElement).open) openings.push(true)
    }).observe(document, { attributeFilter: ['open'], subtree: true })
  })

  return () => page.evaluate(() => (window as unknown as { __openings: boolean[] }).__openings.length)
}

const waitForMenuCode = (page: Page) => expect(page.locator('#header astro-island:not([ssr])')).toHaveCount(1)

const expectClosedAndUnlocked = async (page: Page) => {
  await expect(page.locator('dialog')).toHaveJSProperty('open', false)
  await expect(page.locator('html')).toHaveCSS('overflow-y', 'visible')
}

test.describe('Mobile menu loading', () => {
  test.skip(({ isMobile }) => !isMobile, 'The menu exists only at phone width')

  test('tap Menu before its code loads › should open it once when ready', async ({ page }) => {
    const getOpenings = await countOpenings(page)
    const script = await holdMenuScript(page)
    await page.goto(PATH)
    await script.isHeld()

    for (let i = 0; i < 3; i += 1) await getMenuButton(page).click()
    await expectClosedAndUnlocked(page)

    await script.release()
    await expect(page.getByRole('dialog', { name: en.siteMenu })).toBeVisible()
    await page.keyboard.press('Escape')
    await expectClosedAndUnlocked(page)
    await expect(getMenuButton(page)).toBeFocused()
    expect(await getOpenings()).toBe(1)
  })

  test('tap Menu early and leave the page › should not open it on any page', async ({ page }) => {
    const getOpenings = await countOpenings(page)
    const script = await holdMenuScript(page)
    await page.goto('/en/notes/')
    await page.getByRole('main').locator('a[href^="/en/notes/"]').first().click()
    await expect(page).toHaveURL(/\/en\/notes\/.+/)
    await script.isHeld()

    await getMenuButton(page).click()
    await page.goBack()
    await expect(page).toHaveURL(/\/en\/notes\/$/)
    await getMenuButton(page).click()
    await page.goForward()
    await expect(page).toHaveURL(/\/en\/notes\/.+/)

    await script.release()
    await waitForMenuCode(page)
    await expectClosedAndUnlocked(page)
    expect(await getOpenings()).toBe(0)

    await getMenuButton(page).click()
    await expect(page.getByRole('dialog')).toBeVisible()
  })

  test('tap Menu early, then scroll down › should open it without moving the page', async ({ page }) => {
    const script = await holdMenuScript(page)
    await page.goto(PATH)
    await script.isHeld()
    const getScroll = () => page.evaluate(() => window.scrollY)

    await getMenuButton(page).click()
    // Safari does not focus a tapped button, so the menu has to focus it after the scroll.
    await getMenuButton(page).blur()
    await page.evaluate(() => window.scrollTo({ behavior: 'instant', top: 400 }))
    expect(await getScroll()).toBe(400)

    await script.release()
    await expect(page.getByRole('dialog')).toBeVisible()
    expect(await getScroll()).toBe(400)

    await page.keyboard.press('Escape')
    await expectClosedAndUnlocked(page)
    await expect(getMenuButton(page)).toBeFocused()
    expect(await getScroll()).toBe(400)
  })

  test('tap Menu early, widen and narrow the window › should not open it', async ({ page }) => {
    const getOpenings = await countOpenings(page)
    const script = await holdMenuScript(page)
    await page.goto(PATH)
    await script.isHeld()
    const phone = page.viewportSize()!

    await getMenuButton(page).click()
    await page.setViewportSize({ height: 800, width: 1024 })
    await expect(getMenuButton(page)).toBeHidden()
    await page.setViewportSize(phone)
    await expect(getMenuButton(page)).toBeVisible()

    await script.release()
    await waitForMenuCode(page)
    await expectClosedAndUnlocked(page)
    expect(await getOpenings()).toBe(0)

    await getMenuButton(page).click()
    await expect(page.getByRole('dialog')).toBeVisible()
  })

  test('tap Menu while its code fails to load › should leave the page usable and recover on reload', async ({
    page
  }) => {
    const getOpenings = await countOpenings(page)
    const path = await getMenuScriptPath(page)
    let failures = 0
    await page.addInitScript(() => {
      document.addEventListener('astro:hydration-error', () => Object.assign(window, { __hasFailed: true }))
    })
    await page.route(
      url => url.pathname === path,
      async route => {
        failures += 1
        await route.abort()
      }
    )
    await page.goto(PATH)
    await getMenuButton(page).click()

    await page.waitForFunction(() => '__hasFailed' in window)
    expect(failures).toBeGreaterThan(1)
    await expectClosedAndUnlocked(page)
    await page.mouse.wheel(0, 400)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)

    await page.unrouteAll()
    await page.reload()
    await waitForMenuCode(page)
    await expectClosedAndUnlocked(page)
    expect(await getOpenings()).toBe(0)

    await getMenuButton(page).click()
    await expect(page.getByRole('dialog')).toBeVisible()
  })
})
