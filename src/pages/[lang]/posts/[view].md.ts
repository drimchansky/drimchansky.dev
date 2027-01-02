import type { APIRoute, GetStaticPaths, InferGetStaticPropsType } from 'astro'

import { getLocale } from '@/app/i18n'
import { getPostsViews, renderFeedMarkdown, renderPostsListMarkdown } from '@/components/posts'
import { getSiteOrigin } from '@/shared/functions/getSiteOrigin'
import { markdownResponse } from '@/shared/functions/markdownResponse'

// Like the pages of `[...view].astro`, except for the feed itself: that one is `posts.md`.
export const getStaticPaths = (async () =>
  (await getPostsViews()).flatMap(({ lang, view, ...feed }) =>
    view ? [{ params: { lang, view }, props: { ...feed, view } }] : []
  )) satisfies GetStaticPaths

export const GET: APIRoute<InferGetStaticPropsType<typeof getStaticPaths>> = ({ params, props, site }) => {
  const { posts, view, ...feed } = props
  const locale = getLocale(params.lang)
  const siteOrigin = getSiteOrigin(site)

  return markdownResponse(
    view === 'blog'
      ? renderPostsListMarkdown(locale, siteOrigin, posts, view)
      : renderFeedMarkdown({ ...feed, locale, siteOrigin, year: view })
  )
}
