import type { APIRoute, GetStaticPaths } from 'astro'
import type { CollectionEntry } from 'astro:content'

import { getCollection } from 'astro:content'

import { getLocale } from '@/app/i18n'
import { filterPosts, getPostMarkdown, getPostSlug } from '@/components/posts'
import { getSiteOrigin } from '@/shared/functions/getSiteOrigin'
import { markdownResponse } from '@/shared/functions/markdownResponse'

export const getStaticPaths = (async () => {
  const posts = await getCollection('posts')

  return filterPosts(posts).map(post => {
    const [lang] = post.id.split('/')
    return { params: { lang, note: getPostSlug(post.id) }, props: { post } }
  })
}) satisfies GetStaticPaths

export const GET: APIRoute<{ post: CollectionEntry<'posts'> }> = ({ params, props, site }) =>
  markdownResponse(getPostMarkdown(getLocale(params.lang), getSiteOrigin(site), props.post))
