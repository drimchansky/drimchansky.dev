import type { CollectionEntry } from 'astro:content'

import { IS_TESTING } from '@/shared/functions/env'

import { getPostSlug } from './getPostSlug'
import { isPostsView } from './isPostsView'

export const filterPosts = (posts: CollectionEntry<'posts'>[]) => {
  return posts.filter(post => {
    const slug = getPostSlug(post.id)
    if (isPostsView(slug)) throw new Error(`posts/${post.id} needs another name: /posts/${slug}/ is a list of posts`)

    if (post.data.isDraft) return false
    if (IS_TESTING) return !!post.data.isTestOnly
    if (post.data.isTestOnly) return false
    return true
  })
}
