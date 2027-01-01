import type { CollectionEntry } from 'astro:content'

import type { Locale } from '@/app/i18n'

import { t } from '@/app/i18n'
import { formatIsoDate } from '@/shared/functions/formatIsoDate'
import { getRssUrl } from '@/shared/functions/getRssUrl'
import { requireMarkdownPath } from '@/shared/functions/requireMarkdownPath'

import { getPostsUrl } from './getPostUrl'
import { preparePostsList } from './preparePostsList'

export const renderPostsListMarkdown = (
  locale: Locale,
  siteOrigin: string,
  posts: CollectionEntry<'posts'>[],
  view?: 'blog'
) => {
  const groups = preparePostsList(locale, posts).map(([year, yearPosts]) => {
    const items = yearPosts.map(({ data, url }) => {
      const line = `- [${data.title}](${siteOrigin}${requireMarkdownPath(url)}) — ${formatIsoDate(data.publishingDate)}`
      return data.description ? `${line}\n  ${data.description}` : line
    })

    return `## ${year}\n\n${items.join('\n')}`
  })

  return [
    `# ${t(locale, view ? 'blogPosts' : 'posts')}`,
    [
      `- Canonical: ${siteOrigin}${getPostsUrl(locale)}${view ? `${view}/` : ''}`,
      `- RSS: ${getRssUrl(siteOrigin, locale)}`
    ].join('\n'),
    ...groups
  ].join('\n\n')
}
