import type { CollectionEntry } from 'astro:content'

export const getPostSlug = (id: CollectionEntry<'posts'>['id']) => id.split('/').slice(1).join('/')
