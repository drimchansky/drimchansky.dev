import { addMonths, differenceInMonths, differenceInYears } from 'date-fns'

import type { Locale } from '@/app/i18n'

import { getMonthsText } from './getMonthsText'
import { getYearsText } from './getYearsText'

export const getDurationTextFromMonths = (numMonths: number, locale: Locale) => {
  const date = new Date(0)
  const futureDate = addMonths(date, numMonths)

  const years = differenceInYears(futureDate, date)
  const months = differenceInMonths(futureDate, addMonths(date, years * 12))

  const yearsText = years ? `${years} ${getYearsText(years, locale)}` : ''
  const monthsText = months ? `${months} ${getMonthsText(months, locale)}` : ''

  return [yearsText, monthsText].filter(Boolean).join(locale === 'en' ? ' ' : ' и ')
}
