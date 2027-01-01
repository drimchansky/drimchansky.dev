import type { CollectionEntry } from 'astro:content'

import { IS_TESTING } from '@/shared/functions/env'

export const filterPosts = (posts: CollectionEntry<'posts'>[]) => {
  return posts.filter(post => {
    if (post.data.isDraft) return false
    if (IS_TESTING) return !!post.data.isTestOnly
    if (post.data.isTestOnly) return false
    return true
  })
}
