import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { supportedLocales } from '@/app/i18n'

import { getLegacyForwards, LEGACY_NOTE_SLUGS } from './legacy-notes'

const readRules = () =>
  readFileSync('public/_redirects', 'utf8')
    .split('\n')
    .filter(line => line && !line.startsWith('#'))
    .map(line => line.split(' '))

describe('the old addresses of the posts', () => {
  it.each(supportedLocales)('each lead to a %s post that still exists', locale => {
    const missing = LEGACY_NOTE_SLUGS.filter(slug => !existsSync(`src/content/posts/${locale}/${slug}.mdx`))

    expect(missing).toEqual([])
  })

  it('without a language go straight to the English address by an exact rule each', () => {
    const exactRules = readRules().filter(([from = '']) => /^\/notes(?!\/\*)/.test(from))

    expect(exactRules).toEqual(getLegacyForwards('/notes', '/en/posts').map(([from, to]) => [from, to, '301']))
  })

  it('in any other spelling go to the English function after the exact rules', () => {
    expect(readRules().at(-1)).toEqual(['/notes/*', '/en/notes/:splat', '301'])
  })

  it('do not use up the 100 rules that Cloudflare allows from the first wildcard on', () => {
    const paths = readRules().map(([from = '']) => from)
    const firstWildcard = paths.findIndex(path => path.includes('*'))

    expect(paths.slice(firstWildcard)).toEqual(['/posts/*', '/notes/*'])
  })
})
