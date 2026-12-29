import type { Page } from '@playwright/test'

/** Sets the font size of the browser's own settings, which media queries in `rem` follow too. */
export const setBrowserFontSize = async (page: Page, size: number) => {
  const session = await page.context().newCDPSession(page)
  await session.send('Page.enable')
  await session.send('Page.setFontSizes', { fontSizes: { standard: size } })
}
