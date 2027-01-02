import type { Locale } from '@/app/i18n'

import { t } from '@/app/i18n'
import { formatIsoDate } from '@/shared/functions/formatIsoDate'
import { getRssUrl } from '@/shared/functions/getRssUrl'
import { requireMarkdownPath } from '@/shared/functions/requireMarkdownPath'

import type { FeedByYear, FeedItem } from './prepareFeed'

import { getPostsUrl } from './getPostUrl'
import { renderXPostMarkdown } from './renderXPostMarkdown'

type RenderFeedMarkdownOptions = {
  locale: Locale
  newest: FeedByYear
  siteOrigin: string
  /** The year of the page. Without it, the newest posts of all years. */
  year?: string
  years: FeedByYear
}

export const renderFeedMarkdown = ({ locale, newest, siteOrigin, year, years }: RenderFeedMarkdownOptions) => {
  const postsUrl = getPostsUrl(locale)
  const toMarkdownUrl = (path: string) => `${siteOrigin}${requireMarkdownPath(path)}`

  const renderItem = (level: 2 | 3, item: FeedItem) => {
    if (item.kind === 'x') return renderXPostMarkdown(locale, siteOrigin, level, item)

    return [
      `${'#'.repeat(level)} [${item.title}](${toMarkdownUrl(item.url)})`,
      [`- Published: ${formatIsoDate(item.date)}`, `- Language: ${item.lang ?? locale}`].join('\n'),
      item.excerpt
    ]
      .filter(Boolean)
      .join('\n\n')
  }

  const head = year
    ? [`# ${t(locale, 'posts')} ${year}`, `- Canonical: ${siteOrigin}${postsUrl}${year}/`]
    : [
        `# ${t(locale, 'posts')}`,
        [
          `- Canonical: ${siteOrigin}${postsUrl}`,
          `- RSS: ${getRssUrl(siteOrigin, locale)}`,
          `- [${t(locale, 'blogPosts')}](${toMarkdownUrl(`${postsUrl}blog/`)})`
        ].join('\n')
      ]
  const items = year
    ? years.filter(([value]) => value === year).flatMap(([, yearItems]) => yearItems.map(item => renderItem(2, item)))
    : newest.flatMap(([value, yearItems]) => [`## ${value}`, ...yearItems.map(item => renderItem(3, item))])

  return [
    ...head,
    ...items,
    `## ${t(locale, 'postsByYear')}`,
    years.map(([value]) => `- [${value}](${toMarkdownUrl(`${postsUrl}${value}/`)})`).join('\n')
  ].join('\n\n')
}
