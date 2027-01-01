import { expect, test } from '@playwright/test'

import { supportedLocales } from '@/app/i18n'

import { enableDarkTheme } from './utils/enableDarkTheme'
import { loadPictures } from './utils/loadPictures'
import { openPage } from './utils/openPage'

for (const locale of supportedLocales) {
  test(`Posts page (${locale})`, async ({ page }) => {
    await openPage(page, `/${locale}/posts`)
    await loadPictures(page)

    await expect(page).toHaveScreenshot({
      fullPage: true
    })
  })
}

test('Posts page (dark theme)', async ({ page }) => {
  await openPage(page, '/en/posts')
  await loadPictures(page)

  await enableDarkTheme(page)

  await expect(page).toHaveScreenshot({
    fullPage: true
  })
})
