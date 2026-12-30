import { expect, test } from '@playwright/test'

import { supportedLocales } from '@/app/i18n'

import { enableDarkTheme } from './utils/enableDarkTheme'
import { openPage } from './utils/openPage'

for (const locale of supportedLocales) {
  test(`Note page (${locale})`, async ({ page }) => {
    await openPage(page, `/${locale}/notes/content-test`)

    await expect(page).toHaveScreenshot({
      fullPage: true
    })
  })
}

test('Note page (dark theme)', async ({ page }) => {
  await openPage(page, '/en/notes/content-test')

  await enableDarkTheme(page)

  await expect(page).toHaveScreenshot({
    fullPage: true
  })
})
