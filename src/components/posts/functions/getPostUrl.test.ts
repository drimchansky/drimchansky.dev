import { describe, expect, it } from 'vitest'

import { getPostUrl } from './getPostUrl'

describe('getPostUrl', () => {
  it('builds an English post URL with a locale prefix and a trailing slash', () => {
    expect(getPostUrl('en', 'en/foo')).toBe('/en/notes/foo/')
  })

  it('builds a Russian post URL with a locale prefix and a trailing slash', () => {
    expect(getPostUrl('ru', 'ru/foo')).toBe('/ru/notes/foo/')
  })

  it('keeps a nested slug in the URL path', () => {
    expect(getPostUrl('en', 'en/a/b')).toBe('/en/notes/a/b/')
  })
})
