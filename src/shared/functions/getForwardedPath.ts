// Wrangler's esbuild bundles this file into the Pages Function at `wrangler pages deploy`, outside Astro and Vite,
// so it and everything it imports — transitively — must stay free of `astro:*` modules, `import.meta.glob` and
// `node:` built-ins. Such an import passes `astro check` and `astro build`, and breaks only at deploy.
import { supportedLocales } from '../../app/i18n'
import { getLegacyForwards } from '../legacy-notes'

const forwards = new Map(supportedLocales.flatMap(locale => getLegacyForwards(`/${locale}/notes`, `/${locale}/posts`)))

/** Returns the new address of an old localized address of the posts, and nothing for every other path. */
export const getForwardedPath = (pathname: string): string | undefined => {
  try {
    // Pages also serves a page for doubled slashes and escaped characters.
    return forwards.get(decodeURIComponent(pathname.replace(/\/{2,}/g, '/')))
  } catch {
    return undefined
  }
}
