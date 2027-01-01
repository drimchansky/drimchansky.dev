import type { CollectionEntry } from 'astro:content'

import { describe, expect, it } from 'vitest'

import type { FeedByYear } from './prepareFeed'

import { prepareFeed } from './prepareFeed'

const post = (slug: string, date: string, data = {}): CollectionEntry<'posts'> => ({
  body: 'Body.',
  collection: 'posts',
  data: { publishingDate: new Date(date), title: slug, ...data },
  id: `en/${slug}`
})

const copy = (id: string, date: string, language: 'en' | 'ru' = 'en') => ({
  body: id,
  date: new Date(date),
  id,
  language,
  text: [[[{ text: id }]]],
  url: `https://x.com/drimchansky/status/${id}`
})

const ids = (feed: FeedByYear) => feed.map(([year, items]) => [year, items.map(({ id }) => id)])

describe('prepareFeed', () => {
  it('puts blog posts and copies into one list, newest first', () => {
    const { newest, years } = prepareFeed(
      'en',
      [post('old', '2024-01-01'), post('new', '2026-03-01')],
      [copy('12', '2025-05-01T10:00:00Z'), copy('13', '2026-02-01T10:00:00Z')]
    )
    expect(ids(newest)).toEqual([
      ['2026', ['en/new', '13']],
      ['2025', ['12']],
      ['2024', ['en/old']]
    ])
    expect(years).toEqual(newest)
  })

  it('shows blog posts alone once the last copy is gone', () => {
    expect(ids(prepareFeed('en', [post('a', '2026-01-01')], []).newest)).toEqual([['2026', ['en/a']]])
    expect(prepareFeed('en', [], [])).toEqual({ newest: [], years: [] })
  })

  it('assigns a post to its year in UTC and links the copy to that page', () => {
    const { years } = prepareFeed('ru', [], [copy('1', '2025-12-31T23:59:59Z'), copy('2', '2026-01-01T00:00:00Z')])
    expect(ids(years)).toEqual([
      ['2026', ['2']],
      ['2025', ['1']]
    ])
    expect(years.flatMap(([, items]) => items)).toMatchObject([
      { pageUrl: '/ru/posts/2026/#x-2' },
      { pageUrl: '/ru/posts/2025/#x-1' }
    ])
  })

  it.each([
    ['ru', 'Date Pickers', true, 'en'],
    ['ru', 'Мои заметки о Date Pickers', true, undefined],
    ['en', 'The Future of Social Media', true, undefined],
    ['en', 'Будущее социальных сетей', true, 'ru'],
    ['ru', 'Date Pickers', undefined, undefined]
  ] as const)(
    'on the %s page marks the title "%s", untranslated: %s, as %s',
    (locale, title, isUntranslated, titleLang) => {
      const { newest } = prepareFeed(locale, [post('a', '2026-01-01', { isUntranslated, title })], [])
      const [item] = newest.flatMap(([, items]) => items)
      expect(item).toMatchObject({ title })
      expect(item).toHaveProperty('titleLang', titleLang)
    }
  )

  it('keeps one order for posts of the same moment', () => {
    const date = '2026-01-01T00:00:00Z'
    const posts = [post('a', date), post('b', date)]
    const copies = [copy('9', date), copy('100', date), copy('20', date)]
    const expected = [['2026', ['en/b', 'en/a', '100', '20', '9']]]
    expect(ids(prepareFeed('en', posts, copies).years)).toEqual(expected)
    expect(ids(prepareFeed('en', posts.toReversed(), copies.toReversed()).years)).toEqual(expected)
  })

  it.each([1, 29, 30, 31, 45])('shows at most 30 of %i posts in the feed, and all of them by year', count => {
    const copies = Array.from({ length: count }, (_, index) =>
      copy(String(index + 1), new Date(Date.UTC(2020, index)).toISOString())
    )
    const { newest, years } = prepareFeed('en', [], copies)
    const shown = newest.flatMap(([, items]) => items.map(({ id }) => id))
    expect(shown).toHaveLength(Math.min(count, 30))
    expect(shown[0]).toBe(String(count))
    expect(years.flatMap(([, items]) => items)).toHaveLength(count)
  })

  it('names the language of a text only where it is not the language of the page', () => {
    const posts = [post('translated', '2026-01-03'), post('untranslated', '2026-01-02', { isUntranslated: true })]
    const copies = [copy('2', '2026-01-01T02:00:00Z', 'ru'), copy('1', '2026-01-01T01:00:00Z')]
    const languages = (locale: 'en' | 'ru') =>
      prepareFeed(locale, posts, copies).years.flatMap(([, items]) => items.map(({ lang }) => lang))
    expect(languages('en')).toEqual([undefined, 'ru', 'ru', undefined])
    expect(languages('ru')).toEqual([undefined, 'en', undefined, 'en'])
  })
})
