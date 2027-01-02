import type { CollectionEntry } from 'astro:content'

import { describe, expect, it } from 'vitest'

import { prepareFeed } from './prepareFeed'
import { preparePostsList } from './preparePostsList'

describe('getTitleLanguage', () => {
  it.each([
    ['ru', 'Date Pickers', true, 'en'],
    ['ru', 'Мои заметки о Date Pickers', true, undefined],
    ['en', 'The Future of Social Media', true, undefined],
    ['en', 'Будущее социальных сетей', true, 'ru'],
    ['ru', 'Date Pickers', undefined, undefined]
  ] as const)(
    'on the %s page marks the title "%s", untranslated: %s, as %s in the feed and in the list of titles',
    (locale, title, isUntranslated, titleLang) => {
      const post: CollectionEntry<'posts'> = {
        body: 'Body.',
        collection: 'posts',
        data: { isUntranslated, publishingDate: new Date('2026-01-01'), title },
        id: `${locale}/a`
      }
      const items = [
        ...prepareFeed(locale, [post], []).newest.flatMap(([, feedItems]) => feedItems),
        ...preparePostsList(locale, [post]).flatMap(([, listItems]) => listItems)
      ]
      expect(items).toHaveLength(2)
      for (const item of items) expect(item).toHaveProperty('titleLang', titleLang)
    }
  )
})
