import type { RSSFeedItem } from '@astrojs/rss'
import type { CollectionEntry } from 'astro:content'

import type { Locale } from '@/app/i18n'

import { renderMarkdown } from '@/shared/functions/renderMarkdown'
import { LEGACY_NOTE_SLUGS } from '@/shared/legacy-notes'
import { siteInfo } from '@/shared/site-info'

import { getPostSlug } from './getPostSlug'
import { getPostUrl } from './getPostUrl'

// Feed readers tell posts apart by this id. With a new one, a post that moved from `/notes/` would show up as unread.
const getLegacyGuid = (locale: Locale, slug: string) =>
  `<guid isPermaLink="true">https://${siteInfo.url}/${locale}/notes/${slug}/</guid>`

export const getPostFeedItem = (locale: Locale, { body, data, id }: CollectionEntry<'posts'>): RSSFeedItem => {
  const slug = getPostSlug(id)

  return {
    content: renderMarkdown(body),
    customData: LEGACY_NOTE_SLUGS.includes(slug) ? getLegacyGuid(locale, slug) : undefined,
    description: data.description,
    link: getPostUrl(locale, id),
    pubDate: data.publishingDate,
    title: data.title
  }
}
