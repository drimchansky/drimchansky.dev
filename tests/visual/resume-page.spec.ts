import { type Page, expect, test } from '@playwright/test'

import { supportedLocales } from '@/app/i18n'

import { enableDarkTheme } from './utils/enableDarkTheme'
import { openPage } from './utils/openPage'

const stubDurations = (page: Page) =>
  page.getByTestId('resume-item-duration').evaluateAll(elements => {
    for (const el of elements) el.textContent = '(0 years 0 months)'
  })

for (const locale of supportedLocales) {
  test(`Resume page (${locale})`, async ({ page }) => {
    await openPage(page, `/${locale}/resume`)
    await stubDurations(page)

    await expect(page).toHaveScreenshot({
      fullPage: true
    })
  })
}

test('Resume page (dark theme)', async ({ page }) => {
  await openPage(page, '/en/resume')

  await enableDarkTheme(page)

  await stubDurations(page)

  await expect(page).toHaveScreenshot({
    fullPage: true
  })
})
