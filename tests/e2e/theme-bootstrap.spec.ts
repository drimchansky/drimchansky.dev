import type { Page } from '@playwright/test'
import type { AddressInfo } from 'node:net'

import { expect, test } from '@playwright/test'
import { once } from 'node:events'
import { createServer } from 'node:http'

import { en } from '@/app/i18n/locales/en'

import { getHeaderControls } from './utils/getHeaderControls'
import { seedTheme } from './utils/seedTheme'

type BootstrapRecord = { bodyAtFirstThemeChange: boolean | null }

const observeFirstThemeChange = async (page: Page) => {
  await page.addInitScript(() => {
    const record: BootstrapRecord = { bodyAtFirstThemeChange: null }
    Object.assign(window, { __themeBootstrap: record })

    // documentElement can still be null at document-start, so observe the document and filter.
    const observer = new MutationObserver(mutations => {
      for (const mutation of mutations) {
        if (mutation.target !== document.documentElement) continue
        record.bodyAtFirstThemeChange = document.body !== null
        observer.disconnect()
        return
      }
    })

    observer.observe(document, { attributeFilter: ['data-ui-theme'], attributes: true, subtree: true })
  })
}

/** Serves a page up to the end of its first theme control and never sends the rest, like a stalled connection. */
const serveFirstPart = async (html: string) => {
  const end = '</fieldset>'
  const firstPart = html.slice(0, html.indexOf(end) + end.length)
  const server = createServer(({ url }, response) => {
    if (url !== '/') return response.writeHead(404).end()

    return response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).write(firstPart)
  })
  await once(server.listen(0, 'localhost'), 'listening')

  return {
    stop: () => {
      server.close()
      server.closeAllConnections()
    },
    url: `http://localhost:${(server.address() as AddressInfo).port}/`
  }
}

const getColorScheme = (page: Page) =>
  page.evaluate(() => window.getComputedStyle(document.documentElement).colorScheme)

const getBackground = (page: Page) =>
  page.evaluate(() => window.getComputedStyle(document.documentElement).backgroundColor)

test.describe('Theme bootstrap', () => {
  test('no stored theme › should check the auto radio and follow the system scheme', async ({ isMobile, page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/en/')

    await expect(page.locator('html')).not.toHaveAttribute('data-ui-theme')
    const lightBackground = await getBackground(page)
    await page.emulateMedia({ colorScheme: 'dark' })
    expect(await getBackground(page)).not.toBe(lightBackground)

    const controls = await getHeaderControls(page, isMobile)
    await expect(controls.getByRole('radio', { exact: true, name: en.auto })).toBeChecked()
  })

  for (const theme of ['light', 'dark'] as const) {
    test(`a stored ${theme} theme › should override the system scheme and check its radio`, async ({
      isMobile,
      page
    }) => {
      await page.emulateMedia({ colorScheme: theme === 'dark' ? 'light' : 'dark' })
      await seedTheme(page, theme)

      await page.goto('/en/')

      await expect(page.locator('html')).toHaveAttribute('data-ui-theme', theme)
      expect(await getColorScheme(page)).toBe(theme)
      const controls = await getHeaderControls(page, isMobile)
      await expect(controls.getByRole('radio', { exact: true, name: en[theme] })).toBeChecked()
    })
  }

  test('an unknown stored theme › should fall back to auto', async ({ isMobile, page }) => {
    await seedTheme(page, 'chartreuse')

    await page.goto('/en/')

    await expect(page.locator('html')).not.toHaveAttribute('data-ui-theme')
    const controls = await getHeaderControls(page, isMobile)
    await expect(controls.getByRole('radio', { exact: true, name: en.auto })).toBeChecked()
  })

  test('a stored theme › should be applied before <body> is parsed', async ({ page }) => {
    await seedTheme(page, 'dark')
    await observeFirstThemeChange(page)

    await page.goto('/en/')
    await expect(page.locator('html')).toHaveAttribute('data-ui-theme', 'dark')

    // false means <body> was still unparsed at the first theme change, i.e. the script ran in <head>.
    const record = await page.evaluate(
      () => (window as unknown as { __themeBootstrap: BootstrapRecord }).__themeBootstrap
    )
    expect(record.bodyAtFirstThemeChange).toBe(false)
  })

  test('a page that stalls after the theme control › should already show the stored option, enabled', async ({
    page,
    request
  }) => {
    await seedTheme(page, 'dark')
    const { stop, url } = await serveFirstPart(await (await request.get('/en/')).text())

    try {
      await page.goto(url, { waitUntil: 'commit' })

      const option = page.locator('[data-theme-control] input[value="dark"]')
      await expect(option).toBeChecked()
      await expect(option).toBeEnabled()
    } finally {
      stop()
    }
  })

  test('print a page in the dark theme › should use the light colours', async ({ page }) => {
    await seedTheme(page, 'dark')
    await page.goto('/en/resume/')
    expect(await getColorScheme(page)).toBe('dark')

    await page.emulateMedia({ media: 'print' })

    expect(await getColorScheme(page)).toBe('light')
  })
})
