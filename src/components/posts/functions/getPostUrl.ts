import type { CollectionEntry } from 'astro:content'

import type { Locale } from '@/app/i18n'

import { getPostSlug } from './getPostSlug'

export const getPostsUrl = (locale: Locale) => `/${locale}/posts/`

export const getPostUrl = (locale: Locale, id: CollectionEntry<'posts'>['id']) =>
  `${getPostsUrl(locale)}${getPostSlug(id)}/`
