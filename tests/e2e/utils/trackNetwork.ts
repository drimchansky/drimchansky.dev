import type { Page, Request } from '@playwright/test'

import { expect } from '@playwright/test'

const QUIET_MS = 500

/** Chromium can drop a prefetch without reporting its end, so networkidle can hang. */
export const trackNetwork = (page: Page) => {
  const pending = new Set<Request>()
  let changedAt = 0

  const settle = (request: Request) => {
    if (pending.delete(request)) changedAt = Date.now()
  }
  page.on('request', request => {
    if (request.headers()['sec-purpose']?.startsWith('prefetch')) return

    pending.add(request)
    changedAt = Date.now()
  })
  page.on('requestfinished', settle)
  page.on('requestfailed', settle)

  return async () => {
    await page.waitForLoadState('load')
    const calledAt = Date.now()
    const isQuiet = () => pending.size === 0 && Date.now() - Math.max(calledAt, changedAt) >= QUIET_MS

    await expect.poll(isQuiet, { message: 'The network should become quiet', timeout: 20_000 }).toBe(true)
  }
}
