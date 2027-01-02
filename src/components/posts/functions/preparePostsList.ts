import type { CollectionEntry } from 'astro:content'

import type { Locale } from '@/app/i18n'

import { getPostUrl } from './getPostUrl'
import { getTitleLanguage } from './getTitleLanguage'
import { newestPostFirst } from './newestPostFirst'

export const preparePostsList = (locale: Locale, posts: CollectionEntry<'posts'>[]) => {
  const yearFormatter = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', year: 'numeric' })

  const postsSortedDesc = posts.sort(newestPostFirst).map(({ data, id }) => {
    return {
      data,
      id,
      titleLang: getTitleLanguage(locale, data),
      url: getPostUrl(locale, id),
      year: yearFormatter.format(data.publishingDate)
    }
  })

  const postsByYear = postsSortedDesc.reduce(
    (acc, post) => {
      const existingGroup = acc.find(group => group[0] === post.year)
      if (existingGroup) {
        existingGroup[1].push(post)
      } else {
        acc.push([post.year, [post]])
      }
      return acc
    },
    [] as [string, typeof postsSortedDesc][]
  )

  return postsByYear
}
