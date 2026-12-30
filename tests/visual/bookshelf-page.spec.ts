import { expect, test } from '@playwright/test'

import { supportedLocales } from '@/app/i18n'

import { enableDarkTheme } from './utils/enableDarkTheme'
import { openPage } from './utils/openPage'

for (const locale of supportedLocales) {
  test(`Bookshelf page (${locale})`, async ({ page }) => {
    await openPage(page, `/${locale}/bookshelf`)

    await expect(page).toHaveScreenshot({
      fullPage: true
    })
  })
}

test('Bookshelf page (dark theme)', async ({ page }) => {
  await openPage(page, '/en/bookshelf')

  await enableDarkTheme(page)

  await expect(page).toHaveScreenshot({
    fullPage: true
  })
})
