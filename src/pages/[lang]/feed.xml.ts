import rss from '@astrojs/rss'
import { getCollection } from 'astro:content'

import { supportedLocales, t, type Locale } from '@/app/i18n'
import { filterPosts, getPostFeedItem, newestPostFirst } from '@/components/posts'
import { siteInfo } from '@/shared/site-info'

export async function getStaticPaths() {
  return supportedLocales.map(lang => ({ params: { lang } }))
}

export async function GET({ params }: { params: { lang: Locale } }) {
  const { lang } = params
  const posts = await getCollection('posts', ({ id }) => {
    return id.startsWith(`${lang}/`)
  })

  const sortedPosts = filterPosts(posts).sort(newestPostFirst)

  const descriptions: Record<Locale, string> = {
    en: 'Personal notes and thoughts on web development, technology, learning, and other topics',
    ru: 'Личные заметки и мысли о веб-разработке, технологиях, обучении, и на другие темы'
  }

  return rss({
    customData: `<language>${lang}</language>`,
    description: descriptions[lang],
    items: sortedPosts.map(post => getPostFeedItem(lang, post)),
    site: `https://${siteInfo.url}`,
    title: t(lang, 'feedTitle')
  })
}
