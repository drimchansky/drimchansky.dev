import type { CollectionEntry } from 'astro:content'

import { getCollection } from 'astro:content'

import { IS_TESTING } from '@/shared/functions/env'

import { getXPostUrl } from './getXPostUrl'
import { parseXPostText } from './parseXPostText'

/** Reads one copy of a post from X. Throws when its text is unsafe, or when it has nothing to show. */
const toXPost = ({ body = '', data, id }: Pick<CollectionEntry<'xPosts'>, 'body' | 'data' | 'id'>) => {
  try {
    const text = parseXPostText(body)
    if (text.length === 0 && !data.images && !data.videoStill) throw new Error('The copy has no text and no picture.')
    return { ...data, body, id, text, url: getXPostUrl(id) }
  } catch (error) {
    throw new Error(`x-posts/${id}.md: ${(error as Error).message}`, { cause: error })
  }
}

export type XPost = ReturnType<typeof toXPost>

/**
 * The copies that this build shows, for both languages. It reads the others too, so that a test build also stops at an
 * unsafe copy.
 */
export const getXPosts = async () =>
  (await getCollection('xPosts')).map(toXPost).filter(({ isTestOnly = false }) => isTestOnly === IS_TESTING)
