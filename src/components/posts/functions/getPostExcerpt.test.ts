import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { getPostExcerpt } from './getPostExcerpt'

const post = (body: string, data: { description?: string; title?: string } = {}) => ({
  body,
  data: { publishingDate: new Date(0), title: 'Title', ...data }
})

const realPost = (path: string) => {
  const [, fields = '', ...body] = readFileSync(`src/content/posts/${path}.mdx`, 'utf8').split(/^---$/m)
  const field = (name: string) => new RegExp(`^${name}: '(.*)'$`, 'm').exec(fields)?.[1]
  return post(body.join('---'), { description: field('description'), title: field('title') })
}

describe('getPostExcerpt', () => {
  it('prefers a description that says more than the title', () => {
    expect(getPostExcerpt(post('Body.', { description: ' Summary. ' }))).toBe('Summary.')
    expect(getPostExcerpt(post('Body.', { description: 'Title' }))).toBe('Body.')
    expect(getPostExcerpt(post('Body.', { description: ' ' }))).toBe('Body.')
  })

  it('reads the first paragraph without Markdown signs', () => {
    expect(getPostExcerpt(post('Some **bold** _text_, `code`,\na [link](https://example.com) & more.\n\nNext.'))).toBe(
      'Some bold text, code, a link & more.'
    )
  })

  it('skips everything that is not a paragraph with its own words', () => {
    const body = [
      '# Heading',
      '**[Only a link](https://example.com)**',
      '![Picture](./picture.jpg)',
      '- Item',
      '> Quote',
      '<Component />',
      'First words.'
    ]
    expect(getPostExcerpt(post(body.join('\n\n')))).toBe('First words.')
    expect(getPostExcerpt(post(body.slice(0, -1).join('\n\n')))).toBeUndefined()
  })

  it('keeps 240 characters and cuts longer texts between words', () => {
    const words = (length: number) => 'word '.repeat(60).slice(0, length - 1) + 'x'
    expect(getPostExcerpt(post(words(240)))).toBe(words(240))

    const cut = getPostExcerpt(post(words(241)))
    expect(cut).toBe(`${'word '.repeat(48).trim()}…`)
    expect(cut?.length).toBeLessThanOrEqual(240)
    expect(getPostExcerpt(post(`${'a'.repeat(230)}, ${'b'.repeat(30)}`))).toBe(`${'a'.repeat(230)}…`)
    expect(getPostExcerpt(post('a'.repeat(300)))).toBe(`${'a'.repeat(239)}…`)
  })

  it.each([
    ['en/web-components-in-the-real-world', 'Подробная статья про использование Web Components'],
    ['ru/web-components-in-the-real-world', 'Подробная статья про использование Web Components'],
    ['en/vibe-coding-is-not-an-excuse', 'I would think that such an excuse'],
    ['en/the-future-of-cosial-media', 'Представьте: вы годами ведете'],
    ['ru/macos-setup', 'I am writing this after almost five years'],
    ['en/the-culture-map', 'Мои заметки по книге']
  ])('starts the excerpt of %s with its own words', (path, start) => {
    const excerpt = getPostExcerpt(realPost(path))
    expect(excerpt?.startsWith(start), excerpt).toBe(true)
    expect(excerpt?.length).toBeLessThanOrEqual(240)
  })
})
