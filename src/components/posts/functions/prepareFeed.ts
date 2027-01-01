import type { CollectionEntry } from 'astro:content'

import type { Locale } from '@/app/i18n'

import type { XPost } from './getXPosts'

import { getForeignLanguage } from './getForeignLanguage'
import { getPostExcerpt } from './getPostExcerpt'
import { getPostUrl } from './getPostUrl'
import { getXPostPageUrl } from './getXPostPageUrl'

const FEED_SIZE = 30

/** A post without a translation can still have a translated title, so the letters of the title decide. */
const isTitleIn = (lang: Locale, title: string) => /\p{Script=Cyrillic}/u.test(title) === (lang === 'ru')

const toBlogItem = (locale: Locale, post: CollectionEntry<'posts'>) => {
  const { publishingDate, title } = post.data
  const lang = getForeignLanguage(locale, post.data)

  return {
    date: publishingDate,
    excerpt: getPostExcerpt(post),
    id: post.id,
    kind: 'blog' as const,
    lang,
    title,
    titleLang: lang && isTitleIn(lang, title) ? lang : undefined,
    url: getPostUrl(locale, post.id)
  }
}

const toXItem = (locale: Locale, xPost: XPost) => ({
  ...xPost,
  kind: 'x' as const,
  lang: xPost.language === locale ? undefined : xPost.language,
  pageUrl: getXPostPageUrl(locale, xPost)
})

export type BlogItem = ReturnType<typeof toBlogItem>
export type XItem = ReturnType<typeof toXItem>
export type FeedItem = BlogItem | XItem
export type FeedByYear = [year: string, items: FeedItem[]][]

/** Newest first. Posts of the same moment keep one order in every build: a later post on X has a higher number. */
const newestFirst = (a: FeedItem, b: FeedItem) =>
  b.date.getTime() - a.date.getTime() ||
  a.kind.localeCompare(b.kind) ||
  b.id.length - a.id.length ||
  (a.id < b.id ? 1 : -1)

const groupByYear = (items: FeedItem[]): FeedByYear => {
  const years = new Map<string, FeedItem[]>()
  for (const item of items) {
    const year = String(item.date.getUTCFullYear())
    years.set(year, [...(years.get(year) ?? []), item])
  }
  return [...years]
}

/** Blog posts and copies from X by year: the newest ones for the feed, and all of them for the pages of the years. */
export const prepareFeed = (locale: Locale, posts: CollectionEntry<'posts'>[], xPosts: XPost[]) => {
  const items = [...posts.map(post => toBlogItem(locale, post)), ...xPosts.map(xPost => toXItem(locale, xPost))].sort(
    newestFirst
  )

  return { newest: groupByYear(items.slice(0, FEED_SIZE)), years: groupByYear(items) }
}
