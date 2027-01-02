import type { CollectionEntry } from 'astro:content'

import { describe, expect, it } from 'vitest'

import { filterPosts } from './filterPosts'

const post = (id: string, data = {}): CollectionEntry<'posts'> => ({
  collection: 'posts',
  data: { publishingDate: new Date(0), title: id, ...data },
  id
})

describe('filterPosts', () => {
  it('leaves out drafts and test posts', () => {
    const posts = [post('en/a'), post('en/draft', { isDraft: true }), post('en/test', { isTestOnly: true })]
    expect(filterPosts(posts)).toEqual([posts[0]])
  })

  it.each(['en/blog', 'ru/2026', 'en/0000'])('refuses %s, because that address shows a list of posts', id => {
    expect(() => filterPosts([post(id, { isDraft: true })])).toThrow(id)
  })

  it.each(['en/blogging', 'en/20260', 'en/2026-review', 'en/my-2026'])('accepts %s', id => {
    expect(filterPosts([post(id)])).toHaveLength(1)
  })
})
