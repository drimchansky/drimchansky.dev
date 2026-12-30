import type { AstroIntegration } from 'astro'

import { rename, rmdir } from 'node:fs/promises'

/** Cloudflare Pages answers a missing address with the closest 404.html, but Astro writes that file only for the root. */
export default function localized404(): AstroIntegration {
  return {
    hooks: {
      'astro:build:done': async ({ dir }) => {
        await rename(new URL('ru/404/index.html', dir), new URL('ru/404.html', dir))
        await rmdir(new URL('ru/404/', dir))
      }
    },
    name: 'localized-404'
  }
}
