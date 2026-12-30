import { expect, test } from '@playwright/test'

import { supportedLocales } from '@/app/i18n'

import { enableDarkTheme } from './utils/enableDarkTheme'
import { openPage } from './utils/openPage'

for (const locale of supportedLocales) {
  test(`Home page (${locale})`, async ({ page }) => {
    await openPage(page, `/${locale}/`)

    await expect(page).toHaveScreenshot({
      fullPage: true
    })
  })
}

test('Home page (dark theme)', async ({ page }) => {
  await openPage(page, '/en/')

  await enableDarkTheme(page)

  await expect(page).toHaveScreenshot({
    fullPage: true
  })
})
