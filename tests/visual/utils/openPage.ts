import type { Page } from '@playwright/test'

import { trackNetwork } from '@/shared/functions/trackNetwork'

export const openPage = async (page: Page, path: string) => {
  const waitForQuietNetwork = trackNetwork(page)
  await page.goto(path)
  await waitForQuietNetwork()
}
