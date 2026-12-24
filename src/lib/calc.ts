import { addDays, addMonths, format, intervalToDuration } from 'date-fns'
import type { AreaId, Data, DayLog, Goal, ISODate, Jar, Streak } from '../store/types'
import {
  addDaysISO,
  daysBetween,
  daysLeftInMonth,
  fromISO,
  hhmmToMin,
  iso,
  lastNDays,
  minToHHMM,
  monthDays,
  sameMonth,
  sleepHours,
  weekOf,
  yearInfo,
} from './date'
import { clamp, litres, plural } from './format'

/* ───────── small math helpers ───────── */
export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
export const mean = (xs: number[]) => (xs.length ? sum(xs) / xs.length : 0)
export function stdev(xs: number[]) {
  if (xs.length < 2) return 0
  const m = mean(xs)
  return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)))
}
export const roundTo = (x: number, step: number) => Math.round(x / step) * step
export function joinAnd(xs: string[]) {
  if (xs.length <= 1) return xs.join('')
  return `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`
}

/* ───────── days ───────── */
const EMPTY: DayLog = Object.freeze({
  water: 0,
  steps: 0,
  meals: [],
  supps: [],
  habits: [],
  focus: 0,
  sessions: 0,
  pages: 0,
}) as DayLog
export const emptyDay = (): DayLog => ({ water: 0, steps: 0, meals: [], supps: [], habits: [], focus: 0, sessions: 0, pages: 0 })
export const dayOf = (d: Data, date: ISODate): DayLog => d.days[date] ?? EMPTY

/* ───────── life areas (fixed colour order: slot i ↔ area i) ───────── */
export const AREAS: { id: AreaId; name: string; tone: number }[] = [
  { id: 'health', name: 'Health', tone: 1 },
  { id: 'mind', name: 'Mind', tone: 2 },
  { id: 'money', name: 'Money', tone: 3 },
  { id: 'work', name: 'Work', tone: 4 },
  { id: 'people', name: 'People', tone: 5 },
  { id: 'fun', name: 'Fun', tone: 6 },
  { id: 'growth', name: 'Growth', tone: 7 },
]
export const areaOf = (id?: AreaId) => AREAS.find((a) => a.id === id) ?? AREAS[0]
export const tone = (n: number) => `var(--c${((n - 1) % 8) + 1})`

/* ───────── sleep & readiness ───────── */
export function sleepOn(d: Data, date: ISODate): number | null {
  const s = d.days[date]?.sleep
  return s ? sleepHours(s.bed, s.wake) : null
}

export function sleepStats(d: Data, today: ISODate) {
  const dates = lastNDays(7, today)
  const series = dates.map((date) => ({ date, value: sleepOn(d, date) }))
  const logged = series.filter((x) => x.value != null).map((x) => x.value as number)
  const avg = logged.length ? mean(logged) : null
  const debt = Math.max(0, sum(logged.map((h) => d.targets.sleep - h)))
  const beds = dates
    .map((date) => d.days[date]?.sleep?.bed)
    .filter((b): b is string => !!b)
    .map((b) => {
      const m = hhmmToMin(b)
      return m < 720 ? m + 1440 : m // after midnight counts as the same evening
    })
  return {
    last: sleepOn(d, today),
    avg,
    debt,
    bedAvg: beds.length ? minToHHMM(mean(beds)) : null,
    bedSd: beds.length >= 3 ? stdev(beds) : null,
    series,
  }
}

export function readiness(d: Data, today: ISODate) {
  const st = sleepStats(d, today)
  const day = dayOf(d, today)
  const sleepScore = st.last != null ? Math.round(clamp(st.last / d.targets.sleep) * 100) : null
  const feel = day.energy ?? (day.mood ? (day.mood - 1) * 25 : null)
  const rhythm = st.bedSd != null ? Math.round(clamp(1 - st.bedSd / 120) * 100) : null
  const parts = [
    { label: 'Sleep', score: sleepScore, weight: 0.5 },
    { label: 'How you feel', score: feel, weight: 0.3 },
    { label: 'Bedtime rhythm', score: rhythm, weight: 0.2 },
  ]
  const known = parts.filter((p) => p.score != null)
  const wsum = sum(known.map((p) => p.weight))
  const score = known.length ? Math.round(sum(known.map((p) => (p.score as number) * p.weight)) / wsum) : null
  const note =
    score == null
      ? 'Log last night’s sleep to see how ready you are.'
      : score >= 80
        ? 'A good day to push hard.'
        : score >= 60
          ? 'Steady. Keep the effort moderate.'
          : 'Take it easy today.'
  return { score, parts, note, sleep: st }
}

/* ───────── food ───────── */
export function fuel(d: Data, date: ISODate) {
  const meals = dayOf(d, date).meals
  const kcal = sum(meals.map((m) => m.kcal))
  return {
    kcal,
    protein: sum(meals.map((m) => m.protein)),
    carbs: sum(meals.map((m) => m.carbs)),
    fat: sum(meals.map((m) => m.fat)),
    remaining: d.targets.kcal - kcal,
    pct: d.targets.kcal ? kcal / d.targets.kcal : 0,
  }
}

/** Mifflin–St Jeor estimate of daily calories. */
export function suggestedCalories(p: Data['profile'], ageYears: number | null) {
  if (!p.weightKg || !p.heightCm || ageYears == null) return null
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * ageYears
  const sexAdj = p.sex === 'male' ? 5 : p.sex === 'female' ? -161 : -78
  return roundTo((base + sexAdj) * (p.activity || 1.4), 10)
}

/* ───────── generic daily series ───────── */
export type SeriesKey = 'water' | 'steps' | 'focus' | 'pages'
export function series(d: Data, key: SeriesKey, n: number, end: ISODate) {
  return lastNDays(n, end).map((date) => ({ date, value: d.days[date]?.[key] ?? 0 }))
}

export function waterPace(d: Data, now: Date) {
  const m = now.getHours() * 60 + now.getMinutes()
  const frac = clamp((m - 7 * 60) / (15 * 60)) // 07:00 → 22:00
  const water = dayOf(d, iso(now)).water
  const expected = d.targets.water * frac
  return { water, expected, behind: Math.max(0, expected - water), left: Math.max(0, d.targets.water - water) }
}

export function workoutsWeek(d: Data, today: ISODate) {
  const days = weekOf(today, d.profile.weekStart).map((date) => ({
    date,
    workout: d.days[date]?.workout,
    future: date > today,
  }))
  return { days, count: days.filter((x) => x.workout).length }
}

/* ───────── days without ───────── */
export const MEDALS = [1, 3, 7, 14, 30, 60, 100, 180, 365]
const MEDAL_NAMES = ['First day', '3 days', '1 week', '2 weeks', '1 month', '2 months', '100 days', 'Half a year', '1 year']
export const streakDays = (s: Streak, today: ISODate) => Math.max(0, daysBetween(s.since, today))
export function medal(days: number) {
  let tier = -1
  MEDALS.forEach((m, i) => {
    if (days >= m) tier = i
  })
  const next = MEDALS[tier + 1] ?? null
  const prev = tier >= 0 ? MEDALS[tier] : 0
  return {
    tier,
    name: tier >= 0 ? MEDAL_NAMES[tier] : 'Day one',
    next,
    nextName: next ? MEDAL_NAMES[tier + 1] : null,
    toNext: next ? next - days : 0,
    progress: next ? (days - prev) / (next - prev) : 1,
  }
}

/* ───────── money ───────── */
export function monthSummary(d: Data, date: ISODate, today: ISODate) {
  const days = monthDays(date)
  const isCurrent = sameMonth(date, today)
  const isPast = date.slice(0, 7) < today.slice(0, 7)
  const inMonth = d.txns.filter((t) => sameMonth(t.date, date))
  const expenses = inMonth.filter((t) => t.kind === 'expense')
  const spent = sum(expenses.map((t) => t.amount))
  const income = sum(inMonth.filter((t) => t.kind === 'income').map((t) => t.amount))
  const known = new Set(d.categories.map((c) => c.id))
  const byCategory = d.categories
    .map((c) => ({ id: c.id, name: c.name, tone: c.tone, icon: c.icon, amount: sum(expenses.filter((t) => t.category === c.id).map((t) => t.amount)) }))
    .concat([
      {
        id: '__other',
        name: 'Other',
        tone: 8,
        icon: 'receipt',
        amount: sum(expenses.filter((t) => !known.has(t.category)).map((t) => t.amount)),
      },
    ])
    .filter((c) => c.amount > 0)
  const budget = d.targets.budget
  const dayIndex = isCurrent ? days.indexOf(today) + 1 : isPast ? days.length : 0
  const expected = (budget * dayIndex) / days.length
  const left = budget - spent
  const daysLeft = isCurrent ? daysLeftInMonth(today) : 0
  const perDay = daysLeft > 0 ? Math.max(0, left) / daysLeft : 0
  const daily = days.map((dt) => ({ date: dt, value: sum(expenses.filter((t) => t.date === dt).map((t) => t.amount)) }))
  const pace: 'over' | 'under' | 'on' = spent > expected * 1.08 ? 'over' : spent < expected * 0.92 ? 'under' : 'on'
  const prev = iso(addMonths(fromISO(date), -1))
  const cutoff = isCurrent ? dayIndex : 31
  const prevSpent = sum(
    d.txns
      .filter((t) => t.kind === 'expense' && sameMonth(t.date, prev) && Number(t.date.slice(8)) <= cutoff)
      .map((t) => t.amount),
  )
  const sorted = [...byCategory].sort((a, b) => b.amount - a.amount)
  return {
    days,
    isCurrent,
    spent,
    income,
    net: income - spent,
    savingsRate: income > 0 ? (income - spent) / income : null,
    byCategory,
    biggest: sorted[0] ?? null,
    budget,
    expected,
    left,
    daysLeft,
    perDay,
    daily,
    pace,
    prevSpent,
    txns: [...inMonth].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
  }
}

export function jarStats(j: Jar, today: ISODate) {
  const saved = sum(j.deposits.map((x) => x.amount))
  const remaining = Math.max(0, j.target - saved)
  const first = j.deposits.reduce<ISODate | null>((a, x) => (!a || x.date < a ? x.date : a), null)
  const span = first ? Math.max(30, Math.min(90, daysBetween(first, today))) : 90
  const since = addDaysISO(today, -span)
  const recent = sum(j.deposits.filter((x) => x.date > since && x.date <= today).map((x) => x.amount))
  const avgMonthly = recent / (span / 30.44)
  const monthsLeft = remaining === 0 ? 0 : avgMonthly > 0 ? remaining / avgMonthly : null
  const eta = monthsLeft != null && monthsLeft > 0 ? addDays(fromISO(today), Math.round(monthsLeft * 30.44)) : null
  let needed: number | null = null
  let onPace: boolean | null = null
  if (j.deadline && remaining > 0) {
    const months = Math.max(0.25, daysBetween(today, j.deadline) / 30.44)
    needed = remaining / months
    onPace = avgMonthly >= needed * 0.98
  }
  return { saved, pct: j.target ? clamp(saved / j.target) : 0, remaining, avgMonthly, monthsLeft, eta, needed, onPace, done: remaining === 0 }
}

/* ───────── goals ───────── */
export function goalProgress(g: Goal) {
  if (g.metric && g.metric.target > 0) return clamp(g.metric.current / g.metric.target)
  if (g.steps.length) return g.steps.filter((s) => s.done).length / g.steps.length
  return 0
}

export type PaceStatus = 'done' | 'ahead' | 'on-track' | 'behind' | 'overdue'
export function goalPace(g: Goal, today: ISODate) {
  const progress = goalProgress(g)
  const total = Math.max(1, daysBetween(g.created, g.deadline))
  const expected = clamp(daysBetween(g.created, today) / total)
  const daysLeft = daysBetween(today, g.deadline)
  let status: PaceStatus
  if (progress >= 1) status = 'done'
  else if (daysLeft < 0) status = 'overdue'
  else if (progress >= expected + 0.08) status = 'ahead'
  else if (progress >= expected - 0.08) status = 'on-track'
  else status = 'behind'
  return { progress, expected, status, daysLeft }
}

export const yearStats = yearInfo

/* ───────── habits ───────── */
export function habitWeek(d: Data, habitId: string, today: ISODate) {
  return weekOf(today, d.profile.weekStart).map((date) => ({
    date,
    done: !!d.days[date]?.habits.includes(habitId),
    future: date > today,
  }))
}

export function habitStreak(d: Data, habitId: string, today: ISODate) {
  let n = 0
  let date = d.days[today]?.habits.includes(habitId) ? today : addDaysISO(today, -1)
  while (d.days[date]?.habits.includes(habitId)) {
    n++
    date = addDaysISO(date, -1)
  }
  return n
}

/* ───────── balance across life areas ───────── */
export function lifeBalance(d: Data, today: ISODate) {
  const days = lastNDays(14, today)
  const ms = monthSummary(d, today, today)
  const wk = lastNDays(7, today)
  return AREAS.map((a) => {
    const parts: number[] = []
    const habits = d.habits.filter((h) => h.area === a.id)
    if (habits.length) {
      const hits = sum(habits.map((h) => days.filter((dt) => d.days[dt]?.habits.includes(h.id)).length))
      parts.push(hits / (habits.length * days.length))
    }
    const goals = d.goals.filter((g) => g.area === a.id)
    if (goals.length) {
      parts.push(
        mean(
          goals.map((g) => {
            const p = goalPace(g, today)
            return p.expected > 0 ? clamp(p.progress / p.expected) : 1
          }),
        ),
      )
    }
    if (a.id === 'health') {
      const t = d.targets
      parts.push(
        mean([
          clamp(mean(wk.map((dt) => sleepOn(d, dt) ?? 0)) / t.sleep),
          clamp(mean(wk.map((dt) => d.days[dt]?.steps ?? 0)) / t.steps),
          clamp(mean(wk.map((dt) => d.days[dt]?.water ?? 0)) / t.water),
        ]),
      )
    }
    if (a.id === 'money' && ms.budget > 0 && ms.spent > 0) parts.push(clamp(ms.expected / ms.spent))
    if (a.id === 'mind') {
      const moods = days.map((dt) => d.days[dt]?.mood).filter((m): m is NonNullable<typeof m> => !!m)
      if (moods.length) parts.push((mean(moods) - 1) / 4)
    }
    return { ...a, score: parts.length ? mean(parts) : null }
  })
}

/* ───────── mood ───────── */
export const MOODS = [
  { v: 1, label: 'Rough' },
  { v: 2, label: 'Low' },
  { v: 3, label: 'Okay' },
  { v: 4, label: 'Good' },
  { v: 5, label: 'Great' },
] as const
export const moodLabel = (v: number) => MOODS[Math.max(0, Math.min(4, Math.round(v) - 1))].label
const WEEKDAYS = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays']

export function moodStats(d: Data, today: ISODate) {
  const m30 = lastNDays(30, today)
    .map((dt) => d.days[dt]?.mood)
    .filter((m): m is NonNullable<typeof m> => !!m)
  const by: number[][] = [[], [], [], [], [], [], []]
  lastNDays(120, today).forEach((dt) => {
    const m = d.days[dt]?.mood
    if (m) by[fromISO(dt).getDay()].push(m)
  })
  let best = -1
  let bestAvg = 0
  by.forEach((arr, i) => {
    if (arr.length >= 3 && mean(arr) > bestAvg) {
      bestAvg = mean(arr)
      best = i
    }
  })
  const year = today.slice(0, 4)
  const counts = [0, 0, 0, 0, 0]
  Object.entries(d.days).forEach(([dt, log]) => {
    if (dt.startsWith(year) && log.mood) counts[log.mood - 1]++
  })
  return {
    avg30: m30.length ? mean(m30) : null,
    logged30: m30.length,
    rough30: m30.filter((m) => m === 1).length,
    bestWeekday: best >= 0 ? WEEKDAYS[best] : null,
    counts,
  }
}

/* ───────── focus ───────── */
export function focusWeek(d: Data, today: ISODate) {
  const days = weekOf(today, d.profile.weekStart).map((date) => ({
    date,
    minutes: d.days[date]?.focus ?? 0,
    sessions: d.days[date]?.sessions ?? 0,
    future: date > today,
  }))
  return { days, total: sum(days.map((x) => x.minutes)), sessions: sum(days.map((x) => x.sessions)) }
}

/* ───────── reading ───────── */
export function readingStats(d: Data, today: ISODate) {
  const y = yearInfo(today)
  const done = d.books.filter((b) => b.status === 'done' && b.finished?.startsWith(String(y.year)))
  const goal = d.targets.books
  const expected = goal * y.pct
  const current = d.books.find((b) => b.status === 'reading') ?? null
  const pages14 = lastNDays(14, today).map((dt) => d.days[dt]?.pages ?? 0)
  const pace = mean(pages14)
  const pagesLeft = current ? Math.max(0, current.pages - current.page) : 0
  const toGo = Math.max(0, goal - done.length)
  const avgLen = done.length ? mean(done.map((b) => b.pages)) : 300
  const daysLeft = y.daysLeft + 1
  const pagesNeeded = toGo > 0 ? pagesLeft + Math.max(0, toGo - (current ? 1 : 0)) * avgLen : 0
  return {
    done: done.length,
    doneBooks: done,
    goal,
    expected,
    behind: Math.max(0, Math.floor(expected) - done.length),
    toGo,
    current,
    pace,
    pages14,
    pagesLeft,
    daysToFinish: current && pace > 0 ? Math.ceil(pagesLeft / pace) : null,
    catchUp: toGo > 0 ? Math.ceil(pagesNeeded / daysLeft) : 0,
    daysLeft,
  }
}

/* ───────── life in numbers ───────── */
export function lifeNumbers(d: Data, today: ISODate) {
  const b = d.profile.birthday
  if (!b) return null
  const daysAlive = daysBetween(b, today)
  if (daysAlive < 0) return null
  const birth = fromISO(b)
  const now = fromISO(today)
  const age = intervalToDuration({ start: birth, end: now })
  let next = new Date(now.getFullYear(), birth.getMonth(), birth.getDate())
  if (iso(next) < today) next = new Date(now.getFullYear() + 1, birth.getMonth(), birth.getDate())
  const nextBirthday = daysBetween(today, iso(next))
  const slept = lastNDays(30, today)
    .map((dt) => sleepOn(d, dt))
    .filter((h): h is number => h != null)
  const avgSleep = slept.length ? mean(slept) : 8
  return {
    daysAlive,
    weeksAlive: Math.floor(daysAlive / 7),
    monthsAlive: (age.years ?? 0) * 12 + (age.months ?? 0),
    age: { years: age.years ?? 0, months: age.months ?? 0, days: age.days ?? 0 },
    nextBirthday,
    turning: (age.years ?? 0) + (nextBirthday === 0 ? 0 : 1),
    heartbeats: daysAlive * 24 * 60 * 80,
    breaths: daysAlive * 24 * 60 * 16,
    sleptYears: (daysAlive * (avgSleep / 24)) / 365.25,
    fullMoons: Math.floor(daysAlive / 29.53),
    bornOn: format(birth, 'EEEE'),
  }
}

/* ───────── the morning briefing ───────── */
export function briefing(d: Data, now: Date) {
  const today = iso(now)
  const tasksLeft = d.tasks.filter((t) => t.date === today && !t.done).length
  const doneIds = new Set(dayOf(d, today).habits)
  const habitsLeft = d.habits.filter((h) => !doneIds.has(h.id)).length
  const wp = waterPace(d, now)
  const ms = monthSummary(d, today, today)
  const behind = d.goals.filter((g) => {
    const s = goalPace(g, today).status
    return s === 'behind' || s === 'overdue'
  })
  const counts: string[] = []
  if (tasksLeft) counts.push(plural(tasksLeft, 'task'))
  if (habitsLeft) counts.push(plural(habitsLeft, 'habit'))
  const lines: string[] = []
  if (counts.length) lines.push(`${joinAnd(counts)} left today.`)
  if (wp.behind >= 300) lines.push(`Water is ${litres(roundTo(wp.behind, 50))} behind.`)
  if (ms.pace === 'over' && ms.spent > 0) lines.push('Spending is running ahead of your budget.')
  if (behind.length === 1) lines.push(`“${behind[0].title}” is behind pace.`)
  else if (behind.length > 1) lines.push(`${behind.length} goals are behind pace.`)
  return {
    allClear: lines.length === 0,
    text: lines.length ? lines.join(' ') : 'All clear. Nothing needs you right now.',
    tasksLeft,
    habitsLeft,
    tasksTotal: d.tasks.filter((t) => t.date === today).length,
  }
}
