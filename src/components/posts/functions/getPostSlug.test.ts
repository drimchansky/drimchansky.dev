import { describe, expect, it } from 'vitest'

import { getPostSlug } from './getPostSlug'

describe('getPostSlug', () => {
  it('drops the locale segment from a flat id', () => {
    expect(getPostSlug('en/foo')).toBe('foo')
    expect(getPostSlug('ru/foo')).toBe('foo')
  })

  it('keeps the nested path below the locale segment', () => {
    expect(getPostSlug('en/a/b')).toBe('a/b')
    expect(getPostSlug('ru/a/b/c')).toBe('a/b/c')
  })
})
