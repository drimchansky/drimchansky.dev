import type { CollectionEntry } from 'astro:content'

type DatedPost = Pick<CollectionEntry<'posts'>, 'data'>

export const newestPostFirst = (a: DatedPost, b: DatedPost) =>
  b.data.publishingDate.getTime() - a.data.publishingDate.getTime()
