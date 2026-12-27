import type { Locator, Page } from '@playwright/test'

import { test as base, expect } from '@playwright/test'

import type { ColorTheme } from '@/shared/constants'

import { en } from '@/app/i18n/locales/en'
import { THEME_STORAGE_KEY } from '@/shared/constants'

import { getFromLocalStorage } from './utils/getFromLocalStorage'
import { getHeaderControls } from './utils/getHeaderControls'
import { seedTheme } from './utils/seedTheme'

const getOption = (controls: Locator, theme: ColorTheme) =>
  controls.getByRole('radio', { exact: true, name: en[theme] })

const test = base.extend<{ controls: Locator; html: Locator }>({
  controls: async ({ isMobile, page }, use) => {
    await page.goto('/en/')
    await use(await getHeaderControls(page, isMobile))
  },
  html: async ({ page }, use) => {
    await use(page.locator('html'))
  }
})

const STORAGE_ERROR = 'Storage is blocked'

const denyStorage = async (page: Page, method: 'getItem' | 'setItem') => {
  await page.addInitScript(
    ({ message, name }) => {
      Storage.prototype[name] = () => {
        throw new DOMException(message, 'SecurityError')
      }
    },
    { message: STORAGE_ERROR, name: method }
  )
}

test.describe('Color theme change', () => {
  test('open the website for the first time › should have no theme attribute or stored value', async ({
    controls,
    html,
    page
  }) => {
    await expect(getOption(controls, 'auto')).toBeChecked()
    await expect(html).not.toHaveAttribute('data-ui-theme')
    expect(await getFromLocalStorage(page, THEME_STORAGE_KEY)).toBeNull()
  })

  for (const theme of ['light', 'dark'] as const) {
    test(`choose "${theme}" › should apply and store the ${theme} theme`, async ({ controls, html, page }) => {
      await getOption(controls, theme).click()

      await expect(html).toHaveAttribute('data-ui-theme', theme)
      expect(await getFromLocalStorage(page, THEME_STORAGE_KEY)).toBe(theme)
    })
  }

  test('choose "dark" and then "auto" › should return to the system theme and store the choice', async ({
    controls,
    html,
    page
  }) => {
    await getOption(controls, 'dark').click()
    await getOption(controls, 'auto').click()

    await expect(html).not.toHaveAttribute('data-ui-theme')
    expect(await getFromLocalStorage(page, THEME_STORAGE_KEY)).toBe('auto')
  })

  test('choose "dark" and reload the page › should keep the choice', async ({ controls, html, isMobile, page }) => {
    await getOption(controls, 'dark').click()
    await page.reload()

    await expect(html).toHaveAttribute('data-ui-theme', 'dark')
    await expect(getOption(await getHeaderControls(page, isMobile), 'dark')).toBeChecked()
  })

  test('choose "dark" and follow several links › should keep the choice', async ({
    controls,
    html,
    isMobile,
    page
  }) => {
    await getOption(controls, 'dark').click()

    let currentControls = controls
    for (const id of ['resume', 'notes', 'home'] as const) {
      await currentControls.getByRole('link', { exact: true, name: en[id] }).click()
      await expect(page).toHaveURL(id === 'home' ? /\/en\/$/ : new RegExp(`/en/${id}/?$`))
      await expect(html).toHaveAttribute('data-ui-theme', 'dark')

      currentControls = await getHeaderControls(page, isMobile)
      await expect(getOption(currentControls, 'dark')).toBeChecked()
      await expect(getOption(currentControls, 'dark')).toBeEnabled()
    }
  })

  test('choose a theme in another tab › should apply it and check its option here', async ({
    context,
    controls,
    html,
    isMobile,
    page
  }) => {
    const otherPage = await context.newPage()
    await otherPage.goto('/en/notes/')

    await getOption(await getHeaderControls(otherPage, isMobile), 'dark').click()
    await expect(html).toHaveAttribute('data-ui-theme', 'dark')
    await expect(getOption(controls, 'dark')).toBeChecked()

    await otherPage.evaluate(() => window.localStorage.clear())
    await expect(html).not.toHaveAttribute('data-ui-theme')
    await expect(getOption(controls, 'auto')).toBeChecked()

    await page.bringToFront()
    await getOption(controls, 'light').click()
    await expect(otherPage.locator('html')).toHaveAttribute('data-ui-theme', 'light')
  })
})

base('follow a link with a stored theme › should not fade the header from another theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await seedTheme(page, 'dark')
  await page.goto('/en/notes/')
  // Attached after the load on purpose: a full page load instead of a swap would lose it and fail the test.
  await page.evaluate(() => {
    const fades: string[] = []
    Object.assign(window, { __fades: fades })
    document.addEventListener('transitionrun', ({ propertyName, target }) => {
      if ((target as Element).closest('#header')) fades.push(propertyName)
    })
  })

  await page.getByRole('main').locator('a[href^="/en/notes/"]').first().click()
  await expect(page).toHaveURL(/\/en\/notes\/.+/)

  // The browser reports a transition in the frame after the one that starts it.
  const fades = await page.evaluate(async () => {
    for (let i = 0; i < 3; i += 1) await new Promise(window.requestAnimationFrame)
    return (window as unknown as { __fades?: string[] }).__fades
  })
  expect(fades).toEqual([])
})

base.describe('Color theme change without the site scripts or storage', () => {
  base(
    'choose "dark" before the page scripts load › should keep the choice once they run',
    async ({ isMobile, page }) => {
      const held: Array<() => Promise<void>> = []
      let isHolding = true
      await page.route(/\.js(\?|$)/, async route => {
        if (isHolding) held.push(() => route.continue())
        else await route.continue()
      })
      // The held scripts keep the load event from firing.
      await page.goto('/en/', { waitUntil: 'commit' })
      const dark = getOption(await getHeaderControls(page, isMobile), 'dark')
      await dark.click()
      await expect.poll(() => held.length).toBeGreaterThan(0)

      isHolding = false
      await Promise.all(held.map(release => release()))
      await page.waitForLoadState('networkidle')

      await expect(page.locator('html')).toHaveAttribute('data-ui-theme', 'dark')
      await expect(dark).toBeChecked()
      expect(await getFromLocalStorage(page, THEME_STORAGE_KEY)).toBe('dark')
    }
  )

  for (const method of ['getItem', 'setItem'] as const) {
    base(
      `choose "dark" while storage.${method} throws › should apply it until the next full load`,
      async ({ isMobile, page }) => {
        const errors: string[] = []
        page.on('pageerror', error => errors.push(`${error.name}: ${error.message}`))
        await denyStorage(page, method)
        await page.goto('/en/')

        const controls = await getHeaderControls(page, isMobile)
        await expect(getOption(controls, 'auto')).toBeChecked()
        await getOption(controls, 'dark').click()
        await expect(page.locator('html')).toHaveAttribute('data-ui-theme', 'dark')

        await controls.getByRole('link', { exact: true, name: en.resume }).click()
        await expect(page).toHaveURL(/\/en\/resume\/?$/)
        await expect(page.locator('html')).toHaveAttribute('data-ui-theme', 'dark')
        await expect(getOption(await getHeaderControls(page, isMobile), 'dark')).toBeChecked()
        expect(errors.filter(error => error.includes(STORAGE_ERROR))).toEqual([])
      }
    )
  }
})
