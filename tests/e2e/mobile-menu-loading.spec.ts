import type { Page, Route } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { en } from '@/app/i18n/locales/en'

import { getMenuButton } from './utils/getHeaderControls'
import { serveFirstPart } from './utils/serveFirstPart'

const PATH = '/en/resume/'

const holdScripts = async (page: Page) => {
  const held: Route[] = []
  let isHolding = true
  await page.route('**/*.js', async route => {
    if (isHolding) held.push(route)
    else await route.continue()
  })

  return {
    isHeld: () => expect.poll(() => held.length).toBeGreaterThan(0),
    release: async () => {
      isHolding = false
      await Promise.all(held.map(route => route.continue()))
    }
  }
}

const countOpenings = async (page: Page) => {
  await page.addInitScript(() => {
    const openings: boolean[] = []
    Object.assign(window, { __openings: openings })
    new MutationObserver(mutations => {
      for (const { target } of mutations) if ((target as HTMLDialogElement).open) openings.push(true)
    }).observe(document, { attributeFilter: ['open'], subtree: true })
  })

  return () => page.evaluate(() => (window as unknown as { __openings: boolean[] }).__openings.length)
}

test.describe('Mobile menu loading', () => {
  test.skip(({ isMobile }) => !isMobile, 'The menu exists only at phone width')

  test('tap Menu while the scripts of the page still load › should open it at once and only once', async ({ page }) => {
    const getOpenings = await countOpenings(page)
    const scripts = await holdScripts(page)
    await page.goto(PATH, { waitUntil: 'commit' })
    await scripts.isHeld()

    await getMenuButton(page).click()
    await expect(page.getByRole('dialog')).toBeVisible()

    await scripts.release()
    await page.waitForLoadState('networkidle')
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(getMenuButton(page)).toBeFocused()
    expect(await getOpenings()).toBe(1)
  })

  test('tap Menu on a page that stalls right after the button › should open the whole menu', async ({
    page,
    request
  }) => {
    const html = await (await request.get(PATH)).text()
    const { stop, url } = await serveFirstPart(html, `${en.menu}</span></button>`)

    try {
      await page.goto(url, { waitUntil: 'commit' })
      await getMenuButton(page).click()

      await expect(page.getByRole('dialog').getByRole('link')).toHaveCount(5)
      await expect(page.getByRole('dialog').getByRole('radio')).toHaveCount(3)
    } finally {
      stop()
    }
  })
})
