import { getCollection } from 'astro:content'

import type { Locale } from '@/app/i18n'

import { supportedLocales } from '@/app/i18n'

import { filterPosts } from './filterPosts'
import { getXPosts } from './getXPosts'
import { prepareFeed } from './prepareFeed'

/** What the feed shows in one language, or nothing while there is no copy from X. */
export const getPostsFeed = async (locale: Locale) => {
  const posts = filterPosts(await getCollection('posts', ({ id }) => id.startsWith(`${locale}/`)))
  const xPosts = await getXPosts()

  return xPosts.length > 0 ? { ...prepareFeed(locale, posts, xPosts), posts } : undefined
}

/**
 * The pages of the section while it has a copy from X: the feed itself, `blog` and one per year. Without a copy
 * `/posts/` is the list of blog posts, so these pages would only repeat it.
 */
export const getPostsViews = async () => {
  const views = await Promise.all(
    supportedLocales.map(async lang => {
      const feed = await getPostsFeed(lang)
      if (!feed) return []

      return [undefined, 'blog', ...feed.years.map(([year]) => year)].map(view => ({ ...feed, lang, view }))
    })
  )
  return views.flat()
}
