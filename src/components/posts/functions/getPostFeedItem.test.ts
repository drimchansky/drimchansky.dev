import type { CollectionEntry } from 'astro:content'

import { getRssString } from '@astrojs/rss'
import { describe, expect, it } from 'vitest'

import { supportedLocales, type Locale } from '@/app/i18n'
import { LEGACY_NOTE_SLUGS } from '@/shared/legacy-notes'

import { getPostFeedItem } from './getPostFeedItem'

const renderItem = async (locale: Locale, slug: string) => {
  const post = {
    body: 'Some **text**',
    data: { description: 'About the post', publishingDate: new Date('2026-07-26'), title: 'A post' },
    id: `${locale}/${slug}`
  } as CollectionEntry<'posts'>
  const xml = await getRssString({
    description: 'A feed',
    items: [getPostFeedItem(locale, post)],
    site: 'https://drimchansky.dev',
    title: 'Posts'
  })

  return /<item>.*<\/item>/s.exec(xml)?.[0]
}

describe.each(supportedLocales)('getPostFeedItem for a %s post', locale => {
  it.each(LEGACY_NOTE_SLUGS)('links to the new address of "%s" and keeps its old one as the only id', async slug => {
    expect(await renderItem(locale, slug)).toBe(
      '<item><title>A post</title>' +
        `<link>https://drimchansky.dev/${locale}/posts/${slug}/</link>` +
        `<guid isPermaLink="true">https://drimchansky.dev/${locale}/notes/${slug}/</guid>` +
        '<description>About the post</description>' +
        '<pubDate>Sun, 26 Jul 2026 00:00:00 GMT</pubDate>' +
        '<content:encoded>&lt;p&gt;Some &lt;strong&gt;text&lt;/strong&gt;&lt;/p&gt;\n</content:encoded></item>'
    )
  })

  it('uses the new address of a later post as its id too', async () => {
    const item = await renderItem(locale, 'a-later-post')

    expect(item).toContain(
      `<link>https://drimchansky.dev/${locale}/posts/a-later-post/</link>` +
        `<guid isPermaLink="true">https://drimchansky.dev/${locale}/posts/a-later-post/</guid>`
    )
    expect(item?.match(/<guid/g)).toHaveLength(1)
  })
})
