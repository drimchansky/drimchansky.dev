import { expect, test } from '@playwright/test'

import { en } from '@/app/i18n/locales/en'

import { getHeaderControls } from './utils/getHeaderControls'

test.describe('Header semantics', () => {
  test('activate the skip link › should move focus to the main landmark', async ({ page }) => {
    await page.goto('/en/')

    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: en.skipLink })).toBeFocused()

    await page.keyboard.press('Enter')
    await expect(page.getByRole('main')).toBeFocused()
  })

  test('open a page in the navigation › should mark its link as the current page', async ({ isMobile, page }) => {
    await page.goto('/en/resume/')

    const controls = await getHeaderControls(page, isMobile)
    const navigation = controls.getByRole('navigation', { name: en.mainNavigation })

    await expect(navigation.getByRole('listitem')).toHaveCount(4)
    await expect(navigation.locator('[aria-current]')).toHaveCount(1)
    await expect(navigation.getByRole('link', { name: en.resume })).toHaveAttribute('aria-current', 'page')
  })
})

test.describe('Header without scripts', () => {
  test.use({ javaScriptEnabled: false })

  test('open a page › should show the theme control disabled', async ({ page }) => {
    await page.goto('/en/')

    const options = page.locator('[data-theme-control] input')
    await expect(options).toHaveCount(6)
    for (const option of await options.all()) await expect(option).toBeDisabled()
  })

  test('use the desktop row › should skip to the content and reach every page', async ({ isMobile, page }) => {
    test.skip(isMobile, 'The phone menu needs its script')

    await page.goto('/en/')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('main')).toBeFocused()

    const header = page.getByRole('banner')
    for (const id of ['resume', 'notes', 'bookshelf', 'home'] as const) {
      await header.getByRole('link', { exact: true, name: en[id] }).click()
      await expect(page).toHaveURL(id === 'home' ? /\/en\/$/ : new RegExp(`/en/${id}/?$`))
    }

    await header.getByRole('link', { name: en.toLocale }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru')
  })
})
