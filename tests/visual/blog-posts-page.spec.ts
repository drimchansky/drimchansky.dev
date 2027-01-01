import { expect, test } from '@playwright/test'

import { supportedLocales } from '@/app/i18n'

import { enableDarkTheme } from './utils/enableDarkTheme'
import { openPage } from './utils/openPage'

for (const locale of supportedLocales) {
  test(`Blog posts page (${locale})`, async ({ page }) => {
    await openPage(page, `/${locale}/posts/blog`)

    await expect(page).toHaveScreenshot({
      fullPage: true
    })
  })
}

test('Blog posts page (dark theme)', async ({ page }) => {
  await openPage(page, '/en/posts/blog')

  await enableDarkTheme(page)

  await expect(page).toHaveScreenshot({
    fullPage: true
  })
})
