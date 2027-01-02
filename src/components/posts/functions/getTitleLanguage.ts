import type { CollectionEntry } from 'astro:content'

import type { Locale } from '@/app/i18n'

import { getForeignLanguage } from './getForeignLanguage'

/**
 * The language of a post's title, if it is not the language of the page. A post without a translation can still have a
 * translated title, so the letters of the title decide.
 */
export const getTitleLanguage = (locale: Locale, data: CollectionEntry<'posts'>['data']) => {
  const lang = getForeignLanguage(locale, data)
  return lang && /\p{Script=Cyrillic}/u.test(data.title) === (lang === 'ru') ? lang : undefined
}
