import { describe, expect, it } from 'vitest'

import { requireMarkdownPath } from './requireMarkdownPath'

describe('requireMarkdownPath', () => {
  it('returns Markdown URLs for supported pages', () => {
    expect(requireMarkdownPath('/en/')).toBe('/en/index.md')
    expect(requireMarkdownPath('/ru/posts/a/')).toBe('/ru/posts/a.md')
  })

  it('fails the build rather than interpolating null for unsupported paths', () => {
    expect(() => requireMarkdownPath('/en/posts/a.b/')).toThrow('No Markdown alternate for /en/posts/a.b/')
  })
})
