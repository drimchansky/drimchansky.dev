import type { Page } from '@playwright/test'

/** Loads the pictures far below the visible part too, which a full-page screenshot can otherwise miss. */
export const loadPictures = (page: Page) =>
  page
    .getByRole('main')
    .locator('img')
    .evaluateAll((pictures: HTMLImageElement[]) =>
      Promise.all(
        pictures.map(picture => {
          picture.loading = 'eager'

          return picture.decode()
        })
      )
    )
