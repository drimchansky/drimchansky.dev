import type { AstroIntegration } from 'astro'

import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import postsWeight, { getPageWeight, judgePage } from './posts-weight'

let dist: URL

beforeEach(async () => {
  dist = pathToFileURL(`${await mkdtemp(join(tmpdir(), 'posts-weight-'))}/`)
})

afterEach(() => rm(dist, { recursive: true }))

const write = async (files: Record<string, string>) => {
  for (const [path, content] of Object.entries(files)) {
    const file = fileURLToPath(new URL(`.${path}`, dist))
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, content)
  }
}

const gzip = (...files: string[]) => files.reduce((sum, content) => sum + gzipSync(content).length, 0)

/** Text that gzip cannot make much smaller. */
const noise = (length: number) => {
  let seed = 1
  return Array.from({ length }, () => {
    seed = (seed * 48_271) % 2_147_483_647
    return (seed % 36).toString(36)
  }).join('')
}

const build = () => {
  const lines: string[] = []
  const log = (level: string) => (text: string) => lines.push(`${level} ${text}`)
  const hook = postsWeight().hooks['astro:build:done'] as NonNullable<AstroIntegration['hooks']['astro:build:done']>
  const options = { dir: dist, logger: { info: log('info'), warn: log('warn') } } as unknown as Parameters<
    typeof hook
  >[0]
  return { lines, run: async () => hook(options) }
}

describe('getPageWeight', () => {
  const path = '/en/posts/'

  it('adds up the page, its styles, its scripts and what they import, each once', async () => {
    const html =
      '<link rel="stylesheet" href="/_astro/a.css"><link as="font" href="/a.woff2" rel="preload">' +
      '<link href="/en/feed.xml" rel="alternate"><style>p{}</style><script>inline()</script>' +
      '<script type="module" src="/_astro/a.js"></script><script src="/_astro/a.js"></script><img src="/a.jpg">'
    const a = 'import{b}from"./b.js";import"./c.js";b()'
    const b = 'export const b=()=>import("./c.js")'
    await write({
      '/_astro/a.css': 'a{}',
      '/_astro/a.js': a,
      '/_astro/b.js': b,
      '/_astro/c.js': 'c()',
      '/_astro/unused.js': noise(1000),
      '/en/posts/index.html': html
    })

    expect(await getPageWeight(dist, path)).toBe(gzip(html, 'a{}', a, b, 'c()'))
  })

  it.each([
    ['a missing file', '<script src="/_astro/missing.js"></script>'],
    ['another site', '<link rel="stylesheet" href="https://example.com/a.css">'],
    ['a style that loads another one', '<link rel="stylesheet" href="/import.css">'],
    ['a script that computes an address', '<script type="module" src="/computed.js"></script>'],
    ['a script with an address in parts', '<script type="module" src="/template.js"></script>']
  ])('stops at %s', async (_, html) => {
    await write({
      '/computed.js': 'import(name)',
      '/en/posts/index.html': html,
      '/import.css': '@import "b.css";',
      '/template.js': ['import(`./', '{name}.js`)'].join('$')
    })
    await expect(getPageWeight(dist, path)).rejects.toThrow()
  })
})

describe('judgePage', () => {
  it.each([
    [48_000, false, false],
    [48_001, true, false],
    [53_756, true, false],
    [53_757, true, true]
  ])('judges a list of %i bytes', (size, isWarning, isFailure) => {
    expect(judgePage('/en/posts/2026/', size, true)).toMatchObject({ isFailure, isWarning })
  })

  it('only reports a blog post and the list without copies', () => {
    expect(judgePage('/en/posts/', 28_007, false)).toMatchObject({ isFailure: false, isWarning: false })
    expect(judgePage('/en/posts/', 28_008, false)).toEqual({
      isFailure: false,
      isWarning: true,
      text: '/en/posts/ 28,008 of 28,007 bytes, too heavy'
    })
    expect(judgePage('/en/posts/new/', 90_000, false)).toEqual({
      isFailure: false,
      isWarning: false,
      text: '/en/posts/new/ 90,000 bytes'
    })
  })
})

describe('postsWeight', () => {
  const page = '<p>Page</p>'
  const heavy = `<p>${noise(100_000)}</p>`

  it.each(['/en/posts/', '/ru/posts/blog/', '/en/posts/2026/'])('stops a build when %s is too heavy', async path => {
    const pages = ['en', 'ru'].flatMap(locale => ['', 'blog/', '2026/'].map(view => `/${locale}/posts/${view}`))
    await write(Object.fromEntries(pages.map(name => [`${name}index.html`, name === path ? heavy : page])))

    await expect(build().run()).rejects.toThrow(path)
  })

  it('stops a build when a shared style makes the lists too heavy', async () => {
    const html = '<link rel="stylesheet" href="/a.css">'
    await write({
      '/a.css': noise(100_000),
      '/en/posts/2026/index.html': html,
      '/en/posts/index.html': html,
      '/ru/posts/index.html': page
    })
    await expect(build().run()).rejects.toThrow(/\/en\/posts\/ .*\n\/en\/posts\/2026\/ /)
  })

  it('reports heavy posts and a heavy list without copies, and goes on', async () => {
    await write({
      '/en/posts/date-pickers/index.html': heavy,
      '/en/posts/index.html': heavy,
      '/en/posts/new/index.html': heavy,
      '/ru/posts/index.html': page
    })
    const { lines, run } = build()
    await run()
    expect(lines.map(line => line.replace(/[\d,]+(?= of| bytes)/g, 'N'))).toEqual([
      'warn /en/posts/ N of N bytes, too heavy',
      'warn /en/posts/date-pickers/ N of N bytes, too heavy',
      'info /en/posts/new/ N bytes',
      'info /ru/posts/ N of N bytes'
    ])
  })
})
