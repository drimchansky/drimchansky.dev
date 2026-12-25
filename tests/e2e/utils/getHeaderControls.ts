import type { Page } from '@playwright/test'

/** Returns the part of the header a visitor can use: the desktop row, or the phone menu after opening it. */
export const getHeaderControls = async (page: Page, isMobile: boolean) => {
  if (!isMobile) return page.locator('#header')

  await page.getByTestId('open-mobile-menu-button').click()
  const menu = page.getByTestId('menu')
  await menu.waitFor({ state: 'visible' })

  return menu
}
