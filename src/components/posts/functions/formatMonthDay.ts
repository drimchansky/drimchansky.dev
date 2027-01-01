import type { Locale } from '@/app/i18n'

export const formatMonthDay = (locale: Locale, date: Date) =>
  new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(date)
