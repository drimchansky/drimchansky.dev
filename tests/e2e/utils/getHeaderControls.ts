import type { Page } from '@playwright/test'

import { en } from '@/app/i18n/locales/en'
import { ru } from '@/app/i18n/locales/ru'

export const getMenuButton = (page: Page) => page.getByRole('button', { name: new RegExp(`^(${en.menu}|${ru.menu})$`) })

export const getHeaderControls = async (page: Page, isMobile: boolean) => {
  if (!isMobile) return page.locator('#header')

  const menu = page.getByRole('dialog')
  await getMenuButton(page).click()
  await menu.waitFor()

  return menu
}
