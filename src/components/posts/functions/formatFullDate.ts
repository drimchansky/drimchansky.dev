import type { Locale } from '@/app/i18n'

export const formatFullDate = (locale: Locale, date: Date) =>
  new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', timeZone: 'UTC', year: 'numeric' }).format(date)
