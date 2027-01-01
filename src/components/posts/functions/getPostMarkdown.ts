import type { ImageMetadata } from 'astro'
import type { CollectionEntry } from 'astro:content'

import type { Locale } from '@/app/i18n'

import { renderPostMarkdown } from './renderPostMarkdown'

const assets = import.meta.glob<{ default: ImageMetadata }>('/src/components/posts/assets/*', { eager: true })

export const getPostMarkdown = (locale: Locale, siteOrigin: string, post: CollectionEntry<'posts'>) =>
  renderPostMarkdown({ locale, post, resolveAsset: projectPath => assets[projectPath]?.default.src, siteOrigin })
