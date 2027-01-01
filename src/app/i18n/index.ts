import { en } from './locales/en'
import { ru } from './locales/ru'

export type Locale = 'en' | 'ru'

export type LocaleCollection = {
  404: string
  all: string
  auto: string
  backToPosts: string
  blogPosts: string
  bookshelf: string
  bookType: string
  close: string
  currentlyReading: string
  dark: string
  download: string
  education: string
  familyName: string
  feedTitle: string
  fiction: string
  fullName: string
  givenName: string
  home: string
  hybrid: string
  intro: string
  langEn: string
  langRu: string
  lastUpdated: string
  light: string
  linkToThisPost: string
  location: string
  mainNavigation: string
  markdownPointer: string
  menu: string
  nonFiction: string
  occupation: string
  'on-site': string
  openOnX: string
  opensInNewTab: string
  portrait: string
  posts: string
  postsByYear: string
  postsToShow: string
  present: string
  quotedPostOnX: string
  ratingLabel: string
  remote: string
  resume: string
  siteDescription: string
  siteMenu: string
  skillsAndLanguages: string
  skipLink: string
  skipped: string
  summary: string
  theme: string
  toLocale: string
  untranslated: string
  watchVideoOnX: string
  workingExperience: string
}

export type TokenName = keyof LocaleCollection

const locales: { [key in Locale]: LocaleCollection } = {
  en,
  ru
}

export const supportedLocales = Object.keys(locales) as Locale[]

export const getLocale = (rawLocale: string | undefined): Locale => {
  return supportedLocales.includes(rawLocale as Locale) ? (rawLocale as Locale) : 'en'
}

export const t = (rawLocale: string | undefined, token: TokenName) => {
  return locales[getLocale(rawLocale)][token]
}
