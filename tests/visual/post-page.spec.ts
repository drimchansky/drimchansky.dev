import { expect, test } from '@playwright/test'

import { supportedLocales } from '@/app/i18n'

import { enableDarkTheme } from './utils/enableDarkTheme'
import { openPage } from './utils/openPage'

for (const locale of supportedLocales) {
  test(`Post page (${locale})`, async ({ page }) => {
    await openPage(page, `/${locale}/posts/content-test`)

    await expect(page).toHaveScreenshot({
      fullPage: true
    })
  })
}

test('Post page (dark theme)', async ({ page }) => {
  await openPage(page, '/en/posts/content-test')

  await enableDarkTheme(page)

  await expect(page).toHaveScreenshot({
    fullPage: true
  })
})
