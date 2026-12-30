import { expect, test } from '@playwright/test'

import { supportedLocales } from '@/app/i18n'

import { getHeaderControls } from '../e2e/utils/getHeaderControls'
import { openPage } from './utils/openPage'

for (const locale of supportedLocales) {
  test(`Mobile menu (${locale})`, async ({ isMobile, page }) => {
    if (!isMobile) test.skip()

    await openPage(page, `/${locale}/`)

    await getHeaderControls(page, isMobile)
    await page.mouse.move(0, 0)

    await expect(page).toHaveScreenshot({ fullPage: true })
  })
}
