import { expect, test } from '@playwright/test'

import { t } from '@/app/i18n'

test.describe('Markdown alternates', () => {
  test('every sitemap page advertises a working Markdown twin', async ({ page, request }) => {
    const sitemap = await request.get('/sitemap-0.xml')
    expect(sitemap.ok()).toBe(true)
    const pages = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname)
    expect(pages.length).toBeGreaterThan(0)

    for (const path of pages) {
      await test.step(path, async () => {
        await page.goto(path)

        const href = await page.locator('link[rel="alternate"][type="text/markdown"]').getAttribute('href')
        expect(href).toMatch(/\.md$/)

        const locale = path.split('/')[1]
        const pointer = page.locator('body > div.sr-only[aria-hidden="true"]')
        await expect(pointer).toHaveText(t(locale, 'markdownPointer').replace('{url}', href!))

        const markdown = await request.get(new URL(href!).pathname)
        expect(markdown.ok()).toBe(true)
        expect(markdown.headers()['content-type']).toContain('text/markdown')
        expect(await markdown.text()).toMatch(/^# .+\n\n/)
      })
    }
  })

  for (const [locale, path] of [
    ['en', '/en/missing/'],
    ['ru', '/ru/404.html']
  ] as const) {
    test(`open the 404 page (${locale}) › should not advertise a Markdown twin`, async ({ page }) => {
      await page.goto(path)

      await expect(page.locator('html')).toHaveAttribute('lang', locale)
      await expect(page.locator('link[rel="alternate"][type="text/markdown"]')).toHaveCount(0)
      await expect(page.locator('body > div.sr-only[aria-hidden="true"]')).toHaveCount(0)
    })
  }

  test('fetch a post as Markdown › should carry the metadata, clean headings and built image URLs', async ({
    baseURL,
    request
  }) => {
    const text = await (await request.get('/en/posts/content-test.md')).text()

    expect(text).toContain(
      [
        '# Content Test',
        '',
        '> A test note combining all possible content elements for visual regression testing.',
        '',
        '- Published: 2020-01-01',
        '- Updated: 2020-06-15',
        '- Language: en',
        `- Canonical: ${baseURL}/en/posts/content-test/`
      ].join('\n')
    )
    expect(text).toContain('\n## Heading 2\n')
    expect(text).not.toMatch(/\[#[a-z0-9-]+]/)
    expect(text).toMatch(
      new RegExp(`!\\[A vibe coding meme]\\(${baseURL}/_astro/vibe-coding-is-not-an-excuse_meme\\.[\\w-]+\\.jpg\\)`)
    )
  })

  for (const [locale, path, canonical, heading] of [
    ['en', '/en/posts.md', '/en/posts/', '# Posts'],
    ['ru', '/ru/posts/blog.md', '/ru/posts/blog/', '# Блог'],
    ['ru', '/ru/posts/2020.md', '/ru/posts/2020/', '# Посты 2020']
  ] as const) {
    test(`fetch ${path} › should show the posts of its page`, async ({ baseURL, request }) => {
      const text = await (await request.get(path)).text()

      expect(text.startsWith(`${heading}\n\n- Canonical: ${baseURL}${canonical}\n`)).toBe(true)
      expect(text).toContain(`${baseURL}/${locale}/posts/content-test.md`)
      if (canonical.endsWith('blog/')) {
        expect(text).not.toContain('x.com')
        return
      }

      expect(text).toContain('с переносами строк:  \n— первая строка  \n— вторая строка\n\nВторой пост')
      expect(text).toContain(`- Link: ${baseURL}/${locale}/posts/2020/#x-1000000000000000000000008\n`)
      const [, picture] = text.match(/!\[Two pale mountains below a white sun]\(([^)]+)\)/)!
      expect((await request.get(picture!)).headers()['content-type']).toBe('image/jpeg')
    })
  }

  test('fetch the feeds › should leave out the copies', async ({ request }) => {
    for (const locale of ['en', 'ru']) {
      const feed = await (await request.get(`/${locale}/feed.xml`)).text()
      expect(feed.match(/<item>/g)).toHaveLength(1)
      expect(feed).not.toContain('x.com')
    }
  })

  test('fetch llms.txt › should point at the Markdown pages and the full-content file', async ({
    baseURL,
    request
  }) => {
    const response = await request.get('/llms.txt')
    const text = await response.text()

    expect(response.ok()).toBe(true)
    expect(text).toMatch(/^# Nikita Chernov\n\n> /)
    expect(text).toContain(`- [Resume](${baseURL}/en/resume.md)`)
    expect(text).toContain(`- [Posts](${baseURL}/en/posts.md): Newest posts, with copies of my posts from X\n`)
    expect(text).toContain(`- [Content Test](${baseURL}/en/posts/content-test.md): A test note`)
    expect(text).toContain(`- [Посты](${baseURL}/ru/posts.md)`)
    expect(text).toContain(`- [Full content](${baseURL}/llms-full.txt)`)
  })

  test('fetch llms-full.txt › should concatenate the English pages', async ({ request }) => {
    const response = await request.get('/llms-full.txt')
    const text = await response.text()

    expect(response.ok()).toBe(true)
    for (const heading of ['# Nikita Chernov\n', '# Resume – Nikita Chernov\n', '# Content Test\n', '# Bookshelf\n']) {
      expect(text).toContain(`\n---\n\n${heading}`)
    }
    // Every copy once, those of older years too.
    const copies = [...text.matchAll(/^- Original: (.+)$/gm)].map(([, url]) => url)
    expect(copies).toHaveLength(8)
    expect(new Set(copies).size).toBe(8)
  })
})
