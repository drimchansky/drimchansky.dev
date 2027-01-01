import type { Locale } from '@/app/i18n'

import type { XPost } from './getXPosts'

import { getPostsUrl } from './getPostUrl'

/** A copy has no page of its own. Its link leads to the page of its year, which shows it for good. */
export const getXPostPageUrl = (locale: Locale, { date, id }: Pick<XPost, 'date' | 'id'>) =>
  `${getPostsUrl(locale)}${date.getUTCFullYear()}/#x-${id}`
