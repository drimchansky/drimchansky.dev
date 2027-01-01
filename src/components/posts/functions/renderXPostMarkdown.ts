import type { Locale } from '@/app/i18n'

import { t } from '@/app/i18n'
import { formatIsoDate } from '@/shared/functions/formatIsoDate'

import type { XPost } from './getXPosts'

import { getXPostPageUrl } from './getXPostPageUrl'

/** Two spaces at the end of a line are a line break in Markdown. A backslash there could become part of an address. */
const keepLineBreaks = (body: string) =>
  body
    .trim()
    .replace(/[^\S\n]+$/gm, '')
    .replace(/(?<=[^\n])\n(?=[^\n])/g, '  \n')

const renderPicture = (siteOrigin: string, { description, file }: NonNullable<XPost['videoStill']>) =>
  `![${description.replace(/\s+/g, ' ').replace(/[[\]\\]/g, '\\$&')}](${siteOrigin}${file.src})`

/** A whole copy. Its text is already Markdown that `parseXPostText` has checked. */
export const renderXPostMarkdown = (locale: Locale, siteOrigin: string, level: 2 | 3, xPost: XPost) => {
  const { body, date, images = [], language, quotedPost, url, videoStill } = xPost

  return [
    `${'#'.repeat(level)} ${formatIsoDate(date)}`,
    [`- Link: ${siteOrigin}${getXPostPageUrl(locale, xPost)}`, `- Original: ${url}`, `- Language: ${language}`].join(
      '\n'
    ),
    keepLineBreaks(body),
    ...images.map(picture => renderPicture(siteOrigin, picture)),
    videoStill && `${renderPicture(siteOrigin, videoStill)}\n\n[${t(locale, 'watchVideoOnX')}](${url})`,
    quotedPost && `[${t(locale, 'quotedPostOnX')}](${quotedPost})`
  ]
    .filter(Boolean)
    .join('\n\n')
}
