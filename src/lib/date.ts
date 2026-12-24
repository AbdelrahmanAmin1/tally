import {
  addDays,
  differenceInCalendarDays,
  endOfMonth,
  endOfYear,
  format,
  getDaysInMonth,
  isLeapYear,
  parseISO,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from 'date-fns'
import type { ISODate, WeekStart } from '../store/types'

export const iso = (d: Date): ISODate => format(d, 'yyyy-MM-dd')
export const todayISO = (): ISODate => iso(new Date())
export const fromISO = (s: ISODate): Date => parseISO(s)
export const addDaysISO = (s: ISODate, n: number): ISODate => iso(addDays(fromISO(s), n))
/** Whole days from a to b (b − a). */
export const daysBetween = (a: ISODate, b: ISODate) => differenceInCalendarDays(fromISO(b), fromISO(a))

/** The last n days ending on `end`, oldest first. */
export function lastNDays(n: number, end: ISODate): ISODate[] {
  const out: ISODate[] = []
  for (let i = n - 1; i >= 0; i--) out.push(addDaysISO(end, -i))
  return out
}

/** The 7 days of the week that contains `date`. */
export function weekOf(date: ISODate, weekStart: WeekStart): ISODate[] {
  const start = startOfWeek(fromISO(date), { weekStartsOn: weekStart })
  return Array.from({ length: 7 }, (_, i) => iso(addDays(start, i)))
}

export function monthDays(date: ISODate): ISODate[] {
  const start = startOfMonth(fromISO(date))
  return Array.from({ length: getDaysInMonth(start) }, (_, i) => iso(addDays(start, i)))
}

export const monthKey = (date: ISODate) => date.slice(0, 7) // yyyy-MM
export const sameMonth = (a: ISODate, b: ISODate) => a.slice(0, 7) === b.slice(0, 7)

export function daysLeftInMonth(date: ISODate) {
  // includes today
  return differenceInCalendarDays(endOfMonth(fromISO(date)), fromISO(date)) + 1
}

export function yearInfo(date: ISODate) {
  const d = fromISO(date)
  const daysInYear = isLeapYear(d) ? 366 : 365
  const dayOfYear = differenceInCalendarDays(d, startOfYear(d)) + 1
  const daysLeft = differenceInCalendarDays(endOfYear(d), d) // after today
  return {
    year: d.getFullYear(),
    dayOfYear,
    daysInYear,
    daysLeft,
    pct: dayOfYear / daysInYear,
    week: Math.ceil(dayOfYear / 7),
    weeksInYear: Math.ceil(daysInYear / 7),
    weeksLeft: Math.ceil(daysLeft / 7),
  }
}

export const hhmmToMin = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}
export const minToHHMM = (m: number) => {
  const mm = ((Math.round(m) % 1440) + 1440) % 1440
  return `${String(Math.floor(mm / 60)).padStart(2, '0')}:${String(mm % 60).padStart(2, '0')}`
}

/** Hours between a bedtime and a wake time, crossing midnight when needed. */
export function sleepHours(bed: string, wake: string) {
  let diff = hhmmToMin(wake) - hhmmToMin(bed)
  if (diff <= 0) diff += 1440
  return diff / 60
}

export const nowMinutes = (d = new Date()) => d.getHours() * 60 + d.getMinutes()

export const fmtDay = (s: ISODate, pattern = 'EEEE, d MMMM') => format(fromISO(s), pattern)

/** Best guess for where the week starts, from the device's time zone. */
export function guessWeekStart(): WeekStart {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
    if (/Cairo|Riyadh|Dubai|Kuwait|Qatar|Bahrain|Baghdad|Amman|Beirut|Damascus|Muscat|Aden|Tripoli|Khartoum/.test(tz)) return 6
    if (/America\//.test(tz)) return 0
  } catch {
    /* ignore */
  }
  return 1
}
