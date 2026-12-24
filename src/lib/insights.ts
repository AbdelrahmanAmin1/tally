import { format } from 'date-fns'
import type { Data } from '../store/types'
import {
  dayOf,
  goalPace,
  joinAnd,
  lifeNumbers,
  monthSummary,
  moodLabel,
  moodStats,
  readingStats,
  roundTo,
  sleepStats,
  waterPace,
} from './calc'
import { iso, yearInfo } from './date'
import { compact, duration, hours, litres, money, num, num1, pct, plural } from './format'

export type Intent = 'day' | 'month' | 'track' | 'sleep' | 'mood' | 'life'

export const SUGGESTIONS: { intent: Intent; label: string }[] = [
  { intent: 'day', label: 'What’s on my day?' },
  { intent: 'month', label: 'How’s my month going?' },
  { intent: 'track', label: 'Am I on track?' },
  { intent: 'sleep', label: 'How am I sleeping?' },
  { intent: 'mood', label: 'How have I been feeling?' },
  { intent: 'life', label: 'My life in numbers' },
]

const KEYWORDS: [Intent, RegExp][] = [
  ['month', /money|spend|spent|budget|month|cost|expens|income|save|saving|jar|cash|pound|egp|\$/i],
  ['sleep', /sleep|slept|bed|tired|rest|nap|wake/i],
  ['mood', /mood|feel|feeling|happy|sad|stress|energy|emotion/i],
  ['track', /goal|track|progress|pace|behind|ahead|book|read/i],
  ['life', /life|alive|age|old|birthday|born|year|weeks/i],
  ['day', /today|day|task|todo|to-do|habit|water|plan|agenda|next/i],
]

export function detectIntent(q: string): Intent | null {
  for (const [intent, re] of KEYWORDS) if (re.test(q)) return intent
  return null
}

export interface Answer {
  title: string
  lines: string[]
}

export function answer(d: Data, intent: Intent, now = new Date()): Answer {
  const today = iso(now)
  const cur = d.profile.currency
  switch (intent) {
    case 'day': {
      const tasks = d.tasks.filter((t) => t.date === today)
      const left = tasks.filter((t) => !t.done)
      const parts = (['morning', 'afternoon', 'evening'] as const)
        .map((p) => ({ p, n: left.filter((t) => t.part === p).length }))
        .filter((x) => x.n)
        .map((x) => `${x.n} this ${x.p}`)
      const day = dayOf(d, today)
      const habitsDone = d.habits.filter((h) => day.habits.includes(h.id)).length
      const wp = waterPace(d, now)
      const lines = [
        left.length
          ? `You have ${plural(left.length, 'task')} left (${joinAnd(parts)}). Next up: “${left[0].title}”.`
          : tasks.length
            ? `All ${plural(tasks.length, 'task')} for today are done.`
            : 'No tasks planned for today yet.',
        `${habitsDone} of ${plural(d.habits.length, 'habit')} done so far.`,
        wp.left > 0 ? `Water: ${litres(roundTo(wp.left, 50))} to go to reach ${litres(d.targets.water)}.` : 'Water goal reached.',
        day.focus ? `You’ve focused for ${duration(day.focus)} today.` : 'No focus time yet today.',
      ]
      return { title: format(now, 'EEEE, d MMMM'), lines }
    }
    case 'month': {
      const m = monthSummary(d, today, today)
      const lines = [
        `${format(now, 'MMMM')} so far: ${money(m.spent, cur)} spent of your ${money(m.budget, cur)} budget (${pct(m.budget ? m.spent / m.budget : 0)}).`,
        m.left >= 0
          ? `You can spend ${money(m.perDay, cur)} a day for the ${plural(m.daysLeft, 'day')} left.`
          : `You’re ${money(-m.left, cur)} over budget with ${plural(m.daysLeft, 'day')} to go.`,
      ]
      if (m.biggest) lines.push(`${m.biggest.name} is your biggest category at ${pct(m.biggest.amount / Math.max(1, m.spent))}.`)
      if (m.prevSpent > 0) {
        const diff = m.spent - m.prevSpent
        lines.push(
          `That’s ${money(Math.abs(diff), cur)} ${diff > 0 ? 'more' : 'less'} than at this point last month.`,
        )
      }
      if (m.savingsRate != null) lines.push(`Income this month: ${money(m.income, cur)}, so you’ve kept ${pct(Math.max(0, m.savingsRate))} of it.`)
      return { title: 'Your month', lines }
    }
    case 'track': {
      const paces = d.goals.map((g) => ({ g, p: goalPace(g, today) }))
      const good = paces.filter((x) => x.p.status === 'ahead' || x.p.status === 'on-track' || x.p.status === 'done')
      const behind = paces.filter((x) => x.p.status === 'behind' || x.p.status === 'overdue')
      const lines: string[] = []
      if (!paces.length) lines.push('You haven’t added any goals yet.')
      else lines.push(`${good.length} of ${plural(paces.length, 'goal')} are on track or ahead.`)
      behind.slice(0, 2).forEach(({ g, p }) =>
        lines.push(`Behind: “${g.title}” is ${pct(p.progress)} done; by now it would be ${pct(p.expected)}.`),
      )
      const ahead = paces.filter((x) => x.p.status === 'ahead').sort((a, b) => b.p.progress - b.p.expected - (a.p.progress - a.p.expected))[0]
      if (ahead) lines.push(`Furthest ahead: “${ahead.g.title}” at ${pct(ahead.p.progress)}.`)
      const r = readingStats(d, today)
      if (r.goal) {
        lines.push(
          r.toGo === 0
            ? `Reading: all ${r.goal} books done this year.`
            : `Reading: ${r.done} of ${r.goal} books. ${r.catchUp} pages a day gets you there by 31 December.`,
        )
      }
      return { title: 'Goals and pace', lines }
    }
    case 'sleep': {
      const s = sleepStats(d, today)
      const lines: string[] = []
      lines.push(s.last != null ? `Last night: ${hours(s.last)}.` : 'Last night isn’t logged yet.')
      if (s.avg != null) lines.push(`7-day average: ${hours(s.avg)} against your ${hours(d.targets.sleep)} goal.`)
      if (s.debt > 0.25) lines.push(`Across the week you’re ${hours(s.debt)} short.`)
      if (s.bedAvg) lines.push(`You usually go to bed around ${s.bedAvg}${s.bedSd != null ? `, give or take ${num(s.bedSd)} minutes` : ''}.`)
      return { title: 'Sleep', lines }
    }
    case 'mood': {
      const m = moodStats(d, today)
      const lines: string[] = []
      if (m.avg30 == null) lines.push('Log your mood for a few days and I’ll spot patterns.')
      else {
        lines.push(`Your average mood over 30 days is ${num1(m.avg30)} out of 5 (${moodLabel(m.avg30).toLowerCase()}), from ${plural(m.logged30, 'check-in')}.`)
        if (m.bestWeekday) lines.push(`${m.bestWeekday} tend to be your best days.`)
        if (m.rough30) lines.push(`You logged “Rough” ${m.rough30 === 1 ? 'once' : `${m.rough30} times`} this month.`)
      }
      const e = dayOf(d, today).energy
      if (e != null) lines.push(`Energy today: ${e}%.`)
      return { title: 'How you’ve been', lines }
    }
    case 'life': {
      const y = yearInfo(today)
      const l = lifeNumbers(d, today)
      const lines: string[] = []
      if (l) {
        lines.push(`You’ve been alive ${num(l.daysAlive)} days, about ${num(l.weeksAlive)} weeks.`)
        lines.push(
          l.nextBirthday === 0
            ? `It’s your birthday today. Happy ${l.turning}th!`
            : `You turn ${l.turning} in ${plural(l.nextBirthday, 'day')}.`,
        )
        lines.push(`Your heart has beaten roughly ${compact(l.heartbeats)} times.`)
      } else lines.push('Add your birthday in Me to see your life in numbers.')
      lines.push(`${y.year} is ${pct(y.pct)} done, with ${plural(y.daysLeft, 'day')} left.`)
      return { title: 'Life in numbers', lines }
    }
  }
}
