import type { Page } from '@playwright/test'

import { en } from '@/app/i18n/locales/en'

import { getHeaderControls, getMenuButton } from '../../e2e/utils/getHeaderControls'

export const enableDarkTheme = async (page: Page) => {
  const isPhone = await getMenuButton(page).isVisible()
  const controls = await getHeaderControls(page, isPhone)
  await controls.getByRole('radio', { exact: true, name: en.dark }).click()

  if (isPhone) await controls.getByRole('button', { name: en.close }).click()
  // Keeps the hover style of the last clicked control out of the screenshot.
  await page.mouse.move(0, 0)
}
