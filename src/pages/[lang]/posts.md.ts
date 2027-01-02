import type { APIRoute, GetStaticPaths } from 'astro'

import { getCollection } from 'astro:content'

import { getLocale, supportedLocales } from '@/app/i18n'
import { filterPosts, getPostsFeed, renderFeedMarkdown, renderPostsListMarkdown } from '@/components/posts'
import { getSiteOrigin } from '@/shared/functions/getSiteOrigin'
import { markdownResponse } from '@/shared/functions/markdownResponse'

export const getStaticPaths = (() => supportedLocales.map(lang => ({ params: { lang } }))) satisfies GetStaticPaths

export const GET: APIRoute = async ({ params, site }) => {
  const locale = getLocale(params.lang)
  const siteOrigin = getSiteOrigin(site)
  const feed = await getPostsFeed(locale)
  if (feed) return markdownResponse(renderFeedMarkdown({ ...feed, locale, siteOrigin }))

  const posts = await getCollection('posts', ({ id }) => id.startsWith(`${locale}/`))

  return markdownResponse(renderPostsListMarkdown(locale, siteOrigin, filterPosts(posts)))
}
