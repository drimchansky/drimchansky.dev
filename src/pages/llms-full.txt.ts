import type { APIRoute } from 'astro'

import { getCollection } from 'astro:content'

import { t } from '@/app/i18n'
import { getBookshelfMarkdown } from '@/components/bookshelf'
import { filterPosts, getPostMarkdown, getPostsFeed, newestPostFirst, renderXPostMarkdown } from '@/components/posts'
import { getResumeMarkdown } from '@/components/resume'
import { getSiteOrigin } from '@/shared/functions/getSiteOrigin'
import { renderHomeMarkdown } from '@/shared/functions/renderHomeMarkdown'

export const GET: APIRoute = async ({ site }) => {
  const origin = getSiteOrigin(site)

  const posts = filterPosts(await getCollection('posts', ({ id }) => id.startsWith('en/'))).sort(newestPostFirst)

  // The pages of the years repeat the excerpts of the posts above, so the copies stand here on their own.
  const feed = await getPostsFeed('en')
  const copies = feed?.years.flatMap(([, items]) => items).filter(item => item.kind === 'x') ?? []
  const copiesMarkdown = copies.map(copy => renderXPostMarkdown('en', origin, 2, copy))

  const sections = [
    `# ${t('en', 'fullName')} – full site content\n\n> Every English page of ${origin} in one Markdown file. Russian versions live under ${origin}/ru/ and have Markdown twins too, for example ${origin}/ru/index.md.`,
    renderHomeMarkdown('en', origin),
    await getResumeMarkdown('en', origin),
    ...posts.map(post => getPostMarkdown('en', origin, post)),
    ...(copies.length > 0 ? [['# Copies of my posts from X', ...copiesMarkdown].join('\n\n')] : []),
    await getBookshelfMarkdown('en', origin)
  ]

  return new Response(`${sections.join('\n\n---\n\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  })
}
