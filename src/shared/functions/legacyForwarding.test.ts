import { readdirSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'

import { onRequest } from '../../../functions/_middleware'
import { getForwardedPath } from './getForwardedPath'

// Written out, so that a change to the list in the code does not change the expectation with it.
const PUBLISHED_UNDER_NOTES = [
  'agent-assisted-development-flow',
  'attention-hygiene',
  'date-pickers',
  'macos-setup',
  'my-chatgpt-personalization-experience',
  'the-culture-map',
  'the-future-of-cosial-media',
  'user-focused-engineering',
  'vibe-coding-is-not-an-excuse',
  'web-components-in-the-real-world'
]

describe.each(['en', 'ru'])('the old %s addresses', locale => {
  it.each(['', ...PUBLISHED_UNDER_NOTES.map(slug => `/${slug}`)])('forward every spelling of "/notes%s"', path => {
    const page = `/${locale}/posts${path}/`

    for (const ending of ['', '/', '/index', '/index/', '/index.html']) {
      expect([ending, getForwardedPath(`/${locale}/notes${path}${ending}`)]).toEqual([ending, page])
    }
    expect(getForwardedPath(`/${locale}/notes${path}.md`)).toBe(`/${locale}/posts${path}.md`)
  })

  it('never forward a post that was not published under /notes/', () => {
    const laterSlugs = readdirSync(`src/content/posts/${locale}`)
      .map(file => file.replace(/\.mdx$/, ''))
      .filter(slug => !PUBLISHED_UNDER_NOTES.includes(slug))

    for (const slug of laterSlugs) {
      for (const ending of ['', '/', '/index.html', '.md']) {
        const path = `/${locale}/notes/${slug}${ending}`
        expect([path, getForwardedPath(path)]).toEqual([path, undefined])
      }
    }
  })

  it('never forward the new addresses again', () => {
    for (const path of ['', ...PUBLISHED_UNDER_NOTES.map(slug => `/${slug}`)]) {
      expect(getForwardedPath(`/${locale}/posts${path}/`)).toBeUndefined()
      expect(getForwardedPath(`/${locale}/posts${path}.md`)).toBeUndefined()
    }
  })
})

it.each(['POST', 'PUT', 'DELETE', 'OPTIONS'])('passes a %s request for an old address through', async method => {
  const downstream = new Response(null, { status: 405 })
  const response = await onRequest({
    env: { ASSETS: { fetch: vi.fn() } },
    next: async () => downstream,
    request: new Request('https://example.com/en/notes/date-pickers/', { method })
  })

  expect(response).toBe(downstream)
})
