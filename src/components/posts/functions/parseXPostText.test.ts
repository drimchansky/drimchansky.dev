import { describe, expect, it } from 'vitest'

import { parseXPostText } from './parseXPostText'

describe('parseXPostText', () => {
  it('keeps paragraphs and line breaks', () => {
    expect(parseXPostText('\nOne\ntwo  \nthree\n\nFour\n')).toEqual([
      [[{ text: 'One' }], [{ text: 'two' }], [{ text: 'three' }]],
      [[{ text: 'Four' }]]
    ])
  })

  it('links web addresses and keeps every character of them', () => {
    const href = 'https://example.com/a_b_c/*d*?first=1&second=two#end'
    expect(parseXPostText(`See ${href}.`)).toEqual([[[{ text: 'See ' }, { href, text: href }, { text: '.' }]]])
    expect(parseXPostText('See [the page](http://example.com/a).')).toEqual([
      [[{ text: 'See ' }, { href: 'http://example.com/a', text: 'the page' }, { text: '.' }]]
    ])
  })

  it('does not guess links', () => {
    const text = 'example.com, me@example.com, //example.com, ftp://example.com and 127.0.0.1'
    expect(parseXPostText(text)).toEqual([[[{ text }]]])
  })

  it('reads escaped signs as text', () => {
    const line = parseXPostText('1\\. \\<b> 2 \\* 2 \\_ \\[a]\\(b) #tag &amp; "x"')[0]?.[0]
    expect(line?.map(({ text }) => text).join('')).toBe('1. <b> 2 * 2 _ [a](b) #tag & "x"')
  })

  it('has no paragraphs without text', () => {
    expect(parseXPostText(' \n\n')).toEqual([])
  })

  it.each([
    ['HTML inside a line', 'a <b>b</b>'],
    ['an HTML block', '<script>alert(1)</script>'],
    ['an HTML comment', 'a <!-- b -->'],
    ['a picture of another site', '![a](https://example.com/a.png)'],
    ['a script link', '[a](javascript:alert(1))'],
    ['a disguised script link', '[a](java&#115;cript:alert(1))'],
    ['a data link', '[a](data:text/html,x)'],
    ['a link to this site without its address', '[a](/en/)'],
    ['an automatic mail link', '<me@example.com>'],
    ['a link with a title', '[a](https://example.com "b")'],
    ['a link definition', '[a]: https://example.com'],
    ['a heading', '# a'],
    ['an underlined heading', 'a\n---'],
    ['a list', '- a'],
    ['a numbered list', '1. a'],
    ['a quote', '> a'],
    ['a line', '***'],
    ['bold text', '**a**'],
    ['emphasised text', '_a_'],
    ['code', '`a`'],
    ['a code block', '```\na\n```'],
    ['indented code', '    a'],
    ['cells', '| a |\n| - |\n| b |'],
    ['crossed out text', '~~a~~']
  ])('refuses %s', (_, markdown) => {
    expect(() => parseXPostText(markdown)).toThrow()
  })
})
