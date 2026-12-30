import { expect, test } from '@playwright/test'

import { supportedLocales } from '@/app/i18n'

import { enableDarkTheme } from './utils/enableDarkTheme'
import { openPage } from './utils/openPage'

for (const locale of supportedLocales) {
  test(`Notes page (${locale})`, async ({ page }) => {
    await openPage(page, `/${locale}/notes`)

    await expect(page).toHaveScreenshot({
      fullPage: true
    })
  })
}

test('Notes page (dark theme)', async ({ page }) => {
  await openPage(page, '/en/notes')

  await enableDarkTheme(page)

  await expect(page).toHaveScreenshot({
    fullPage: true
  })
})
