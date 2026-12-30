import type { Page, Request } from '@playwright/test'

import { setTimeout as delay } from 'node:timers/promises'

const POLL_MS = 100
const QUIET_MS = 500
const TIMEOUT_MS = 20_000

/** Playwright's own wait for a quiet network can hang, because Chromium can drop a prefetch without reporting its end. */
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

    while (pending.size > 0 || Date.now() - Math.max(calledAt, changedAt) < QUIET_MS) {
      if (Date.now() - calledAt > TIMEOUT_MS) {
        const urls = [...pending].map(request => request.url()).join(', ')
        throw new Error(`The network should become quiet within ${TIMEOUT_MS} ms. Still loading: ${urls || 'nothing'}`)
      }
      await delay(POLL_MS)
    }
  }
}
