import { expect, test } from '@playwright/test'

import { en } from '@/app/i18n/locales/en'

import { getHeaderControls } from './utils/getHeaderControls'
import { seedTheme } from './utils/seedTheme'

const PALETTE = {
  dark: {
    background: 'oklch(0.2221 0.004 80)',
    focus: 'oklch(0.767 0.165 163.27)',
    headerHover: 'oklch(0.2221 0.004 80)',
    headerOutline: 'oklch(0.59 0.004 80)',
    menuHover: 'oklch(0.3211 0.004 80)',
    menuOutline: 'oklch(0.55 0.004 80)',
    selectedFill: 'oklch(0.2221 0.004 80)',
    text: 'oklch(0.95 0 0)',
    themeOutline: 'oklch(0.8163 0.005 80)'
  },
  light: {
    background: 'oklch(0.9851 0 0)',
    focus: 'oklch(0.5 0.14 163.27)',
    headerHover: 'oklch(0.9006 0.004 80)',
    headerOutline: 'oklch(0.61 0.004 80)',
    menuHover: 'oklch(0.9006 0.004 80)',
    menuOutline: 'oklch(0.61 0.004 80)',
    selectedFill: 'oklch(1 0 0)',
    text: 'oklch(0.269 0 0)',
    themeOutline: 'oklch(0.5103 0.005 80)'
  }
}

test.describe('Site colours', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`the ${theme} theme › should use the site palette`, async ({ isMobile, page }) => {
      const { background, focus, headerOutline, menuOutline, text, themeOutline } = PALETTE[theme]
      await seedTheme(page, theme)
      await page.goto('/en/resume/')

      await expect(page.locator('html')).toHaveCSS('background-color', background)
      await expect(page.locator('html')).toHaveCSS('color', text)

      const controls = await getHeaderControls(page, isMobile)
      const current = controls.getByRole('link', { name: en.resume })
      await expect(current).toHaveCSS('border-top-color', isMobile ? menuOutline : headerOutline)
      const selected = controls.getByRole('group').getByText(en[theme], { exact: true })
      await expect(selected).toHaveCSS('border-top-color', themeOutline)
      await expect(selected).toHaveCSS('background-color', PALETTE[theme].selectedFill)

      await page.keyboard.press('Tab')
      await expect(page.locator(':focus-visible')).toHaveCSS('outline-color', focus)
    })

    test(`a link under the pointer in the ${theme} theme › should get the hover fill and leave the current page as it is`, async ({
      isMobile,
      page
    }) => {
      const { headerHover, menuHover, selectedFill } = PALETTE[theme]
      await seedTheme(page, theme)
      await page.goto('/en/resume/')
      const controls = await getHeaderControls(page, isMobile)

      const link = controls.getByRole('link', { name: en.notes })
      await link.hover()

      await expect(link).toHaveCSS('background-color', isMobile ? menuHover : headerHover)
      await expect(controls.getByRole('link', { name: en.resume })).toHaveCSS('background-color', selectedFill)
    })
  }
})
