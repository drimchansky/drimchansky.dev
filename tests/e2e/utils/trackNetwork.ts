import type { Page, Request } from '@playwright/test'

import { expect } from '@playwright/test'

/** The same quiet time as Playwright's `networkidle`. */
const QUIET_MS = 500

/**
 * Follows the requests of a page and returns a wait for a quiet network. Call it before the page opens.
 *
 * Playwright's `networkidle` does not fit here. Chromium can drop a prefetch without reporting its end, and then the page
 * never counts as idle. It also returns at once when the page was idle before. This wait ignores prefetches and starts a
 * new quiet time on every call.
 */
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
