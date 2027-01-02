import type { CollectionEntry } from 'astro:content'

import type { Locale } from '@/app/i18n'

type PostData = Pick<CollectionEntry<'posts'>['data'], 'isTestOnly' | 'isUntranslated'>

/** The language of a post's text, if it is not the language of the page. */
export const getForeignLanguage = (locale: Locale, { isTestOnly, isUntranslated }: PostData): Locale | undefined => {
  // The untranslated fixture exercises the notice with prose written in the page language.
  if (!isUntranslated || isTestOnly) return undefined
  return locale === 'en' ? 'ru' : 'en'
}
