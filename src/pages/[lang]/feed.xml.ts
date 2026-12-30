import rss from '@astrojs/rss'
import { getCollection } from 'astro:content'

import { supportedLocales, t, type Locale } from '@/app/i18n'
import { filterNotes, getNoteUrl, newestNoteFirst } from '@/components/notes'
import { renderMarkdown } from '@/shared/functions/renderMarkdown'
import { siteInfo } from '@/shared/site-info'

export async function getStaticPaths() {
  return supportedLocales.map(lang => ({ params: { lang } }))
}

export async function GET({ params }: { params: { lang: Locale } }) {
  const { lang } = params
  const notes = await getCollection('notes', ({ id }) => {
    return id.startsWith(`${lang}/`)
  })

  const sortedNotes = filterNotes(notes).sort(newestNoteFirst)

  const descriptions: Record<Locale, string> = {
    en: 'Personal notes and thoughts on web development, technology, learning, and other topics',
    ru: 'Личные заметки и мысли о веб-разработке, технологиях, обучении, и на другие темы'
  }

  return rss({
    customData: `<language>${lang}</language>`,
    description: descriptions[lang],
    items: sortedNotes.map(note => ({
      content: renderMarkdown(note.body),
      description: note.data.description,
      link: getNoteUrl(lang, note.id),
      pubDate: note.data.publishingDate,
      title: note.data.title
    })),
    site: `https://${siteInfo.url}`,
    title: t(lang, 'feedTitle')
  })
}
