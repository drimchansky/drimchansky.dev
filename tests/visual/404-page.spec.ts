import { expect, test } from '@playwright/test'

import { enableDarkTheme } from './utils/enableDarkTheme'
import { openPage } from './utils/openPage'

test('404 page', async ({ page }) => {
  await openPage(page, '/non-existent-page')

  await expect(page).toHaveScreenshot({
    fullPage: true
  })
})

test('404 page (ru)', async ({ page }) => {
  await openPage(page, '/ru/404.html')

  await expect(page).toHaveScreenshot({
    fullPage: true
  })
})

test('404 page (dark theme)', async ({ page }) => {
  await openPage(page, '/non-existent-page')

  await enableDarkTheme(page)

  await expect(page).toHaveScreenshot({
    fullPage: true
  })
})
