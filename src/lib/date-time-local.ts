export type LocalDateTimeParts = { date: string; time: string }
export const APP_LOCALE = 'en-KE'

const LOCAL_DATE_TIME = /^(?:(\d{4}-\d{2}-\d{2}))?(?:T(\d{2}:\d{2})?)?/i
const LOCAL_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

function isValidLocalDate(value: string): boolean {
  const match = LOCAL_DATE.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

/** Keeps the app's existing wall-clock datetime-local representation intact. */
export function splitLocalDateTime(value: string): LocalDateTimeParts {
  const match = LOCAL_DATE_TIME.exec(value)
  return match ? { date: match[1] ?? '', time: match[2] ?? '' } : { date: '', time: '' }
}

/** A datetime-local value is complete only when both date and time are chosen. */
export function joinLocalDateTime(date: string, time: string): string {
  const validDate = isValidLocalDate(date)
  const validTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)
  if ((date && !validDate) || (time && !validTime)) return ''
  if (validDate && validTime) return `${date}T${time}`
  if (validDate) return `${date}T`
  if (validTime) return `T${time}`
  return ''
}

export function isCompleteLocalDateTime(value: string): boolean {
  const { date, time } = splitLocalDateTime(value)
  return isValidLocalDate(date) && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)
}

export function getLocaleTimeFormat(locale = APP_LOCALE): '12h' | '24h' {
  const { hourCycle } = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions()
  return hourCycle === 'h11' || hourCycle === 'h12' ? '12h' : '24h'
}

export function formatLocalTime(value: string, locale = APP_LOCALE): string {
  const match = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value) ? value.split(':') : null
  if (!match) return 'Choose time'
  const date = new Date(Date.UTC(2000, 0, 1, Number(match[0]), Number(match[1])))
  return new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(date)
}
