import { describe, expect, it } from 'vitest'

import { getPostsUrl, getPostUrl } from './getPostUrl'

describe('getPostsUrl', () => {
  it('builds the URL of the list with a locale prefix and a trailing slash', () => {
    expect(getPostsUrl('en')).toBe('/en/posts/')
    expect(getPostsUrl('ru')).toBe('/ru/posts/')
  })
})

describe('getPostUrl', () => {
  it('builds an English post URL with a locale prefix and a trailing slash', () => {
    expect(getPostUrl('en', 'en/foo')).toBe('/en/posts/foo/')
  })

  it('builds a Russian post URL with a locale prefix and a trailing slash', () => {
    expect(getPostUrl('ru', 'ru/foo')).toBe('/ru/posts/foo/')
  })

  it('keeps a nested slug in the URL path', () => {
    expect(getPostUrl('en', 'en/a/b')).toBe('/en/posts/a/b/')
  })
})
