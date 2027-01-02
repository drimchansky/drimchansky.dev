import type { AstroIntegration } from 'astro'

import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'

import { supportedLocales } from '../app/i18n'
import { isPostsView } from '../components/posts/functions/isPostsView'

/** Every copy from X makes the lists longer. Above this size, which the bookshelf had in January 2027, the build stops. */
export const MAX_LIST_SIZE = 53_756
export const WARNING_SIZE = 48_000

/** The sizes of January 2027 plus a margin. A page above its own limit is only reported. */
const REPORTED_LIMITS: Record<string, number> = {
  '/en/posts/': 28_007,
  '/en/posts/agent-assisted-development-flow/': 29_503,
  '/en/posts/attention-hygiene/': 30_637,
  '/en/posts/date-pickers/': 27_564,
  '/en/posts/macos-setup/': 31_470,
  '/en/posts/my-chatgpt-personalization-experience/': 28_499,
  '/en/posts/the-culture-map/': 31_752,
  '/en/posts/the-future-of-cosial-media/': 28_685,
  '/en/posts/user-focused-engineering/': 29_389,
  '/en/posts/vibe-coding-is-not-an-excuse/': 27_988,
  '/en/posts/web-components-in-the-real-world/': 28_735,
  '/ru/posts/': 28_504,
  '/ru/posts/agent-assisted-development-flow/': 30_569,
  '/ru/posts/attention-hygiene/': 32_095,
  '/ru/posts/date-pickers/': 28_112,
  '/ru/posts/macos-setup/': 32_078,
  '/ru/posts/my-chatgpt-personalization-experience/': 29_286,
  '/ru/posts/the-culture-map/': 31_709,
  '/ru/posts/the-future-of-cosial-media/': 28_674,
  '/ru/posts/user-focused-engineering/': 29_371,
  '/ru/posts/vibe-coding-is-not-an-excuse/': 28_557,
  '/ru/posts/web-components-in-the-real-world/': 28_729
}

const LOADED_TAG = /<(?:link|script)\b[^>]*>/g
const LITERAL_IMPORT = /\b(?:from|import)\s*\(?\s*(["'`])([^"'`$]+)\1/g
const COMPUTED_IMPORT = /\bimport\s*\((?!\s*["'`][^"'`$]+["'`])/

const getAttribute = (tag: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1]

/** The addresses of the styles and scripts that a page names in its HTML. */
const getLoadedFiles = (html: string) =>
  (html.match(LOADED_TAG) ?? []).flatMap(tag => {
    if (tag.startsWith('<script')) return getAttribute(tag, 'src') ?? []

    const isLoaded =
      /^(stylesheet|modulepreload)$/.test(getAttribute(tag, 'rel') ?? '') ||
      /^(script|style)$/.test(getAttribute(tag, 'as') ?? '')
    return isLoaded ? (getAttribute(tag, 'href') ?? []) : []
  })

/**
 * The gzip bytes of the HTML, styles and scripts that a first visit downloads. Pictures and fonts are not part of it.
 * Anything that it cannot follow is an error, so a page never looks lighter than it is.
 */
export const getPageWeight = async (dist: URL, path: string) => {
  const html = await readFile(new URL(`.${path}index.html`, dist))
  const origin = 'http://site'
  const queue = getLoadedFiles(html.toString()).map(file => new URL(file, origin + path))
  const files = new Set<string>()
  let total = gzipSync(html).length

  for (let url = queue.pop(); url; url = queue.pop()) {
    if (url.origin !== origin) throw new Error(`${path} loads ${url.href} from another site`)
    if (files.has(url.pathname)) continue

    files.add(url.pathname)
    const content = await readFile(new URL(`.${url.pathname}`, dist))
    const source = content.toString()
    total += gzipSync(content).length
    if (url.pathname.endsWith('.css') ? source.includes('@import') : COMPUTED_IMPORT.test(source)) {
      throw new Error(`${url.pathname} on ${path} loads another file that this check cannot name`)
    }
    if (url.pathname.endsWith('.css')) continue
    for (const [, , file] of source.matchAll(LITERAL_IMPORT)) queue.push(new URL(file!, url))
  }

  return total
}

const format = (size: number) => size.toLocaleString('en')

/** What the build says about a page, and whether it has to stop. */
export const judgePage = (path: string, size: number, isList: boolean) => {
  const limit = isList ? MAX_LIST_SIZE : REPORTED_LIMITS[path]
  const isOver = limit !== undefined && size > limit
  const text = `${path} ${format(size)}${limit ? ` of ${format(limit)}` : ''} bytes${isOver ? ', too heavy' : ''}`

  return { isFailure: isOver && isList, isWarning: isOver || (isList && size > WARNING_SIZE), text }
}

const getPostsPages = async (dist: URL) => {
  const pages = await Promise.all(
    supportedLocales.map(async locale => {
      const root = `/${locale}/posts/`
      const entries = await readdir(new URL(`.${root}`, dist), { withFileTypes: true })
      const slugs = entries.filter(entry => entry.isDirectory()).map(({ name }) => name)
      // Without a copy from X there are no such lists, and the page of the section names the titles only.
      const hasFeed = slugs.some(isPostsView)

      return [
        { isList: hasFeed, path: root },
        ...slugs.toSorted().map(slug => ({ isList: isPostsView(slug), path: `${root}${slug}/` }))
      ]
    })
  )
  return pages.flat().filter(({ path }) => existsSync(new URL(`.${path}index.html`, dist)))
}

/** Weighs every page of Posts. A feed, a list of blog posts or a year that is too heavy stops the build. */
export default function postsWeight(): AstroIntegration {
  return {
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const failures: string[] = []
        for (const { isList, path } of await getPostsPages(dir)) {
          const { isFailure, isWarning, text } = judgePage(path, await getPageWeight(dir, path), isList)
          if (isWarning) logger.warn(text)
          else logger.info(text)
          if (isFailure) failures.push(text)
        }
        if (failures.length > 0) throw new Error(`Posts are too heavy to publish:\n${failures.join('\n')}`)
      }
    },
    name: 'posts-weight'
  }
}
