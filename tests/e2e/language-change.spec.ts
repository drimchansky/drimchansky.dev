import { expect, test } from '@playwright/test'

import { en } from '@/app/i18n/locales/en'
import { ru } from '@/app/i18n/locales/ru'

import { getHeaderControls } from './utils/getHeaderControls'

for (const path of ['/missing/', '/en/missing/', '/ru/missing/']) {
  test(`click on language switcher at ${path} › should open the home page in Russian`, async ({ isMobile, page }) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { name: en['404'] })).toBeVisible()

    const controls = await getHeaderControls(page, isMobile)
    await controls.getByRole('link', { name: en.toLocale }).click()

    await expect(page).toHaveURL(/\/ru\/$/)
    await expect(page.getByRole('heading', { name: ru.fullName })).toBeVisible()
  })
}

// The local preview answers every missing address with the English page, so the Russian one is opened by its file name.
test('click on language switcher on the Russian 404 page › should open the English home page', async ({
  isMobile,
  page
}) => {
  await page.goto('/ru/404.html')
  await expect(page.getByRole('heading', { name: ru['404'] })).toBeVisible()

  const controls = await getHeaderControls(page, isMobile)
  await controls.getByRole('link', { name: ru.toLocale }).click()

  await expect(page).toHaveURL(/\/en\/$/)
  await expect(page.getByRole('heading', { name: en.fullName })).toBeVisible()
})

test('click on the home button on the Russian 404 page › should open the Russian home page', async ({ page }) => {
  await page.goto('/ru/404.html')
  await page.getByRole('main').getByRole('link', { name: ru.home }).click()

  await expect(page).toHaveURL(/\/ru\/$/)
  await expect(page.getByRole('heading', { name: ru.fullName })).toBeVisible()
})

test.describe('Language change', () => {
  test.beforeEach(async ({ isMobile, page }) => {
    await page.goto('/en/')
    const controls = await getHeaderControls(page, isMobile)
    await controls.getByRole('link', { name: en.toLocale }).click()
    await expect(page).toHaveURL(/\/ru\/$/)
  })

  test('click on language switcher › should change the site language to Russian', async ({ isMobile, page }) => {
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru')

    const controls = await getHeaderControls(page, isMobile)
    await expect(controls.getByRole('link', { name: ru.toLocale })).toHaveAttribute('lang', 'en')
  })

  test('click on language switcher and then reload the page › should maintain the selected language', async ({
    isMobile,
    page
  }) => {
    await page.reload()

    await expect(page).toHaveURL(/\/ru\/$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru')
    const controls = await getHeaderControls(page, isMobile)
    await expect(controls.getByRole('link', { name: ru.toLocale })).toBeVisible()
  })

  test('click on language switcher and then navigate to another page › should maintain the selected language', async ({
    isMobile,
    page
  }) => {
    const controls = await getHeaderControls(page, isMobile)
    await controls.getByRole('link', { name: ru.resume }).click()

    await expect(page).toHaveURL(/\/ru\/resume\/$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru')
  })

  test('click on language switcher twice › should toggle between languages', async ({ isMobile, page }) => {
    const controls = await getHeaderControls(page, isMobile)
    await controls.getByRole('link', { name: ru.toLocale }).click()

    await expect(page).toHaveURL(/\/en\/$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  })
})
