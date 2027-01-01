import type { CollectionEntry } from 'astro:content'

import type { Locale } from '@/app/i18n'

import { getPostSlug } from './getPostSlug'

export const getPostUrl = (locale: Locale, id: CollectionEntry<'posts'>['id']) => `/${locale}/notes/${getPostSlug(id)}/`
