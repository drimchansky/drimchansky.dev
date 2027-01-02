import type { CollectionEntry } from 'astro:content'

import MarkdownIt from 'markdown-it'

const MAX_LENGTH = 240

// Reads HTML as HTML, so a component inside a post never shows up as text.
const parser = new MarkdownIt({ html: true })

const getFirstParagraph = (markdown: string) => {
  const tokens = parser.parse(markdown, {})

  for (const [index, { level, type }] of tokens.entries()) {
    if (type !== 'paragraph_open' || level > 0) continue

    let isInLink = false
    let hasOwnText = false
    let text = ''
    for (const { content, type } of tokens[index + 1]?.children ?? []) {
      if (type === 'link_open') isInLink = true
      else if (type === 'link_close') isInLink = false
      else if (type === 'softbreak' || type === 'hardbreak') text += ' '
      else if (type === 'text' || type === 'code_inline') {
        text += content
        hasOwnText ||= !isInLink && content.trim() !== ''
      }
    }
    // A post can open with a link to the article that it is about. That line says less than the next one.
    if (hasOwnText) return text
  }
}

const shorten = (text: string) => {
  if (text.length <= MAX_LENGTH) return text

  const lastSpace = text.lastIndexOf(' ', MAX_LENGTH - 1)
  const cut = text.slice(0, lastSpace > 0 ? lastSpace : MAX_LENGTH - 1)
  return `${cut.replace(/[\s,;:–—-]+$/, '')}…`
}

/** The first lines of a blog post in the feed: its description, or else its first paragraph. */
export const getPostExcerpt = ({ body = '', data }: Pick<CollectionEntry<'posts'>, 'body' | 'data'>) => {
  const description = data.description?.trim()
  const text = description && description !== data.title.trim() ? description : getFirstParagraph(body)

  return text && shorten(text.replace(/\s+/g, ' ').trim())
}
