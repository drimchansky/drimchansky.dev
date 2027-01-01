import type { ImageMetadata } from 'astro'
import type { CollectionEntry } from 'astro:content'

import { describe, expect, it } from 'vitest'

import type { XPost } from './getXPosts'

import { prepareFeed } from './prepareFeed'
import { renderFeedMarkdown } from './renderFeedMarkdown'
import { renderXPostMarkdown } from './renderXPostMarkdown'

const siteOrigin = 'https://example.com'

const post: CollectionEntry<'posts'> = {
  body: 'First paragraph.',
  collection: 'posts',
  data: { isUntranslated: true, publishingDate: new Date('2025-05-01'), title: 'A post' },
  id: 'en/a-post'
}

const copy = (overrides: Partial<XPost> = {}): XPost => ({
  body: '\nA copy.\n',
  date: new Date('2026-12-31T23:30:00Z'),
  id: '12',
  language: 'en',
  text: [],
  url: 'https://x.com/drimchansky/status/12',
  ...overrides
})

const picture = (src: string, description: string) => ({
  description,
  file: { format: 'jpg', height: 1, src, width: 1 } as ImageMetadata
})

describe('renderFeedMarkdown', () => {
  const feed = { ...prepareFeed('en', [post], [copy()]), locale: 'en', siteOrigin } as const

  it('shows the newest posts by year and links the other lists', () => {
    expect(renderFeedMarkdown(feed)).toBe(
      [
        '# Posts',
        '',
        '- Canonical: https://example.com/en/posts/',
        '- RSS: https://example.com/en/feed.xml',
        '- [Blog posts](https://example.com/en/posts/blog.md)',
        '',
        '## 2026',
        '',
        '### 2026-12-31',
        '',
        '- Link: https://example.com/en/posts/2026/#x-12',
        '- Original: https://x.com/drimchansky/status/12',
        '- Language: en',
        '',
        'A copy.',
        '',
        '## 2025',
        '',
        '### [A post](https://example.com/en/posts/a-post.md)',
        '',
        '- Published: 2025-05-01',
        '- Language: ru',
        '',
        'First paragraph.',
        '',
        '## Posts by year',
        '',
        '- [2026](https://example.com/en/posts/2026.md)',
        '- [2025](https://example.com/en/posts/2025.md)'
      ].join('\n')
    )
  })

  it('shows one year with its own canonical address', () => {
    const result = renderFeedMarkdown({ ...feed, year: '2025' })
    expect(result).toMatch(/^# Posts 2025\n\n- Canonical: https:\/\/example\.com\/en\/posts\/2025\/\n\n## \[A post]/)
    expect(result).not.toContain('A copy.')
    expect(result).toContain('- [2026](https://example.com/en/posts/2026.md)')
  })
})

describe('renderXPostMarkdown', () => {
  it('keeps line breaks, and adds pictures, the still of a video and the quoted post', () => {
    const body = 'One \ntwo\nhttps://example.com/a\n\n\nthree\n'
    const images = [picture('/_astro/a.jpg', 'A [small]\n  picture'), picture('/_astro/b.jpg', 'B')]
    const videoStill = picture('/_astro/c.jpg', 'C')
    const quotedPost = 'https://x.com/someone/status/1'

    expect(renderXPostMarkdown('ru', siteOrigin, 2, copy({ body, images, quotedPost, videoStill }))).toBe(
      [
        '## 2026-12-31',
        '',
        '- Link: https://example.com/ru/posts/2026/#x-12',
        '- Original: https://x.com/drimchansky/status/12',
        '- Language: en',
        '',
        'One  ',
        'two  ',
        'https://example.com/a',
        '',
        '',
        'three',
        '',
        '![A \\[small\\] picture](https://example.com/_astro/a.jpg)',
        '',
        '![B](https://example.com/_astro/b.jpg)',
        '',
        '![C](https://example.com/_astro/c.jpg)',
        '',
        '[Смотреть видео в X](https://x.com/drimchansky/status/12)',
        '',
        '[Процитированный пост в X](https://x.com/someone/status/1)'
      ].join('\n')
    )
  })
})
