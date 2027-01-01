import MarkdownIt from 'markdown-it'

export type XPostPart = { href?: string; text: string }

/** Paragraphs of lines. Each line holds plain texts and links in reading order. */
export type XPostText = XPostPart[][][]

// Lets the parser report HTML and links with any scheme, so they can be rejected instead of shown as text.
const parser = new MarkdownIt({ html: true, linkify: true })
parser.linkify.set({ fuzzyEmail: false, fuzzyIP: false, fuzzyLink: false }).add('mailto:', null).add('ftp:', null)
parser.linkify.add('//', null)
parser.validateLink = () => true

const ESCAPE_HINT = 'Put a backslash before a character that Markdown would read as formatting.'

const requireWebLink = (href: string) => {
  const url = URL.parse(href)
  if (url?.protocol !== 'https:' && url?.protocol !== 'http:') {
    throw new Error(`Only links to https:// and http:// addresses are allowed, not "${href}".`)
  }
  return href
}

/**
 * Reads the text of a copy from X. Posts there have no formatting, so everything beyond paragraphs, line breaks and
 * links to web pages is an error: the build stops instead of changing the text or publishing HTML.
 */
export const parseXPostText = (markdown: string): XPostText => {
  const env: NonNullable<Parameters<typeof parser.render>[1]> = {}
  const blocks = parser.parse(markdown, env).filter(({ type }) => !/^paragraph_(open|close)$/.test(type))
  if (Object.keys(env.references ?? {}).length > 0) {
    throw new Error(`The text holds a link definition, which Markdown hides. ${ESCAPE_HINT}`)
  }

  return blocks.map(({ children, type }) => {
    if (type !== 'inline') throw new Error(`The text holds "${type}", which is not plain text. ${ESCAPE_HINT}`)

    const lines: XPostPart[][] = [[]]
    let href: string | undefined
    for (const token of children ?? []) {
      if (token.type === 'text') {
        if (token.content) lines.at(-1)!.push(href ? { href, text: token.content } : { text: token.content })
      } else if (token.type === 'softbreak' || token.type === 'hardbreak') {
        lines.push([])
      } else if (token.type === 'link_open' && !token.attrGet('title')) {
        href = requireWebLink(String(token.attrGet('href')))
      } else if (token.type === 'link_close') {
        href = undefined
      } else {
        throw new Error(`The text holds "${token.type}", which is not plain text. ${ESCAPE_HINT}`)
      }
    }
    return lines
  })
}
