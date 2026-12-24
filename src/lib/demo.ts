import { addMonths, format, getDaysInMonth, startOfMonth } from 'date-fns'
import type { Book, Category, Data, DayLog, Goal, Habit, ISODate, Jar, Meal, Task, Txn } from '../store/types'
import { addDaysISO, fromISO, iso, minToHHMM, nowMinutes } from './date'
import { DEMO_SCALE } from './format'
import { uid } from './storage'

/** Small seeded random generator so the demo looks the same every time. */
function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const DEFAULT_CATEGORIES = (): Category[] => [
  { id: 'home', name: 'Home', tone: 1, icon: 'house' },
  { id: 'food', name: 'Food', tone: 2, icon: 'utensils' },
  { id: 'transport', name: 'Transport', tone: 3, icon: 'bus' },
  { id: 'fun', name: 'Fun', tone: 4, icon: 'gamepad' },
  { id: 'shopping', name: 'Shopping', tone: 5, icon: 'bag' },
  { id: 'health', name: 'Health', tone: 6, icon: 'stethoscope' },
  { id: 'bills', name: 'Bills', tone: 7, icon: 'receipt' },
]

export const STARTER_HABITS = (): Habit[] => [
  { id: uid(), name: 'Stretch 10 min', area: 'health', icon: 'stretch' },
  { id: uid(), name: 'Read 10 pages', area: 'mind', icon: 'book' },
  { id: uid(), name: 'Log every expense', area: 'money', icon: 'wallet' },
  { id: uid(), name: 'Plan tomorrow', area: 'work', icon: 'calendar' },
]

const DEMO_HABITS: (Habit & { p: number })[] = [
  { id: 'h-stretch', name: 'Stretch 10 min', area: 'health', icon: 'stretch', p: 0.72 },
  { id: 'h-read', name: 'Read 10 pages', area: 'mind', icon: 'book', p: 0.76 },
  { id: 'h-meditate', name: 'Meditate 5 min', area: 'mind', icon: 'leaf', p: 0.5 },
  { id: 'h-journal', name: 'Write three lines', area: 'mind', icon: 'pen', p: 0.55 },
  { id: 'h-log', name: 'Log every expense', area: 'money', icon: 'wallet', p: 0.82 },
  { id: 'h-plan', name: 'Plan tomorrow', area: 'work', icon: 'calendar', p: 0.6 },
  { id: 'h-family', name: 'Call family', area: 'people', icon: 'phone', p: 0.42 },
  { id: 'h-create', name: 'Make something', area: 'fun', icon: 'camera', p: 0.36 },
  { id: 'h-lang', name: 'Practise a language', area: 'growth', icon: 'languages', p: 0.52 },
  { id: 'h-code', name: 'Code for an hour', area: 'growth', icon: 'code', p: 0.66 },
]

const BOOKS: [string, string, number][] = [
  ['Atomic Habits', 'James Clear', 320],
  ['Deep Work', 'Cal Newport', 296],
  ['The Psychology of Money', 'Morgan Housel', 256],
  ['Project Hail Mary', 'Andy Weir', 476],
  ['Palace Walk', 'Naguib Mahfouz', 512],
  ['The Midnight Library', 'Matt Haig', 304],
  ['Show Your Work!', 'Austin Kleon', 224],
  ['Clean Code', 'Robert C. Martin', 464],
  ['Man’s Search for Meaning', 'Viktor E. Frankl', 184],
  ['The Alchemist', 'Paulo Coelho', 208],
  ['Thinking, Fast and Slow', 'Daniel Kahneman', 499],
]

/** Fill `base` with a believable year of data, ending today. */
export function buildDemo(base: Data, today: ISODate, now = new Date()): Data {
  const r = rng(2027)
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)]
  const k = DEMO_SCALE[base.profile.currency] ?? 1
  const amt = (egp: number) => {
    const v = egp * k
    const step = v >= 1000 ? 50 : v >= 100 ? 5 : 1
    return Math.max(1, Math.round(v / step) * step)
  }
  const nowMin = nowMinutes(now)
  const dayFrac = Math.min(1, Math.max(0, (nowMin - 7 * 60) / (15 * 60)))
  const year = Number(today.slice(0, 4))

  /* ── days ── */
  const days: Record<ISODate, DayLog> = {}
  let mood = 3.8
  for (let i = 420; i >= 1; i--) {
    const date = addDaysISO(today, -i)
    const dow = fromISO(date).getDay()
    const weekend = dow === 5 || dow === 6
    mood = Math.min(5, Math.max(1, mood * 0.5 + (3.6 + (weekend ? 0.4 : 0)) * 0.5 + (r() - 0.5) * 2.9))
    const bed = 22 * 60 + 40 + Math.round(r() * 150)
    const wake = 6 * 60 + 30 + Math.round(r() * 110) + (weekend ? 50 : 0)
    const focus = weekend ? Math.round(r() * 60) : 25 + Math.round(r() * 170)
    const habits = DEMO_HABITS.filter((h) => r() < h.p).map((h) => h.id)
    days[date] = {
      water: 1400 + Math.round(r() * 16) * 100,
      steps: weekend ? 2500 + Math.round(r() * 11000) : 4800 + Math.round(r() * 6800),
      sleep: r() < 0.92 ? { bed: minToHHMM(bed), wake: minToHHMM(wake) } : undefined,
      mood: r() < 0.88 ? (Math.round(mood) as DayLog['mood']) : undefined,
      energy: i <= 30 ? 45 + Math.round(r() * 50) : undefined,
      meals: [],
      supps: ['s-d', 's-omega', 's-mag', 's-b12'].filter(() => r() < 0.8),
      habits,
      focus,
      sessions: Math.floor(focus / 25),
      pages: habits.includes('h-read') ? 10 + Math.round(r() * 30) : r() < 0.3 ? Math.round(r() * 15) : 0,
      workout: [1, 3, 6].includes(dow) && r() < 0.8 ? pick(['Gym', 'Gym', 'Run', 'Swim']) : r() < 0.08 ? 'Walk' : undefined,
    }
  }
  // a couple of notes for the year in pixels
  const notes: [number, string][] = [
    [3, 'Long walk by the sea'],
    [9, 'Finished a hard chapter'],
    [17, 'Dinner with the family'],
    [26, 'Shipped the first version'],
  ]
  notes.forEach(([ago, note]) => {
    const dt = addDaysISO(today, -ago)
    if (days[dt]) days[dt] = { ...days[dt], note, mood: 5 }
  })

  const meals: Meal[] = [
    { id: uid(), name: 'Foul with eggs and bread', kcal: 520, protein: 28, carbs: 58, fat: 18, time: '08:30' },
    { id: uid(), name: 'Grilled chicken with rice', kcal: 680, protein: 48, carbs: 74, fat: 16, time: '13:45' },
    { id: uid(), name: 'Greek yogurt with honey', kcal: 210, protein: 15, carbs: 26, fat: 5, time: '17:15' },
    { id: uid(), name: 'Tuna salad', kcal: 430, protein: 34, carbs: 18, fat: 22, time: '20:30' },
  ]
  const yesterday = addDaysISO(today, -1)
  days[yesterday] = { ...days[yesterday], meals: meals.map((m) => ({ ...m, id: uid() })) }
  days[today] = {
    water: Math.max(250, Math.round((2500 * dayFrac * 0.8) / 250) * 250),
    steps: Math.round(8000 * dayFrac * 0.85),
    sleep: { bed: '23:40', wake: '07:10' },
    mood: 4,
    energy: 78,
    meals: meals.filter((m) => Number(m.time.slice(0, 2)) * 60 <= Math.max(nowMin, 8 * 60 + 30)),
    supps: ['s-d', 's-omega'],
    habits: ['h-stretch', 'h-log', 'h-code'],
    focus: nowMin > 10 * 60 ? 50 : 25,
    sessions: nowMin > 10 * 60 ? 2 : 1,
    pages: 12,
  }

  /* ── tasks ── */
  const partDone = (end: number) => nowMin >= end
  const tasks: Task[] = [
    { id: uid(), title: 'Prepare tomorrow’s slides', date: today, part: 'morning', done: true, area: 'work' },
    { id: uid(), title: 'Pay the internet bill', date: today, part: 'morning', done: partDone(12 * 60), area: 'money' },
    { id: uid(), title: 'Answer two client emails', date: today, part: 'afternoon', done: partDone(17 * 60), area: 'work' },
    { id: uid(), title: 'Gym: legs', date: today, part: 'afternoon', done: false, area: 'health' },
    { id: uid(), title: 'Reply to Mariam about Saturday', date: today, part: 'evening', done: false, area: 'people' },
    { id: uid(), title: 'Read 20 pages', date: today, part: 'evening', done: false, area: 'mind' },
    { id: uid(), title: 'Plan tomorrow', date: today, part: 'evening', done: false, area: 'work' },
    { id: uid(), title: 'Buy a birthday gift', date: addDaysISO(today, 1), part: 'afternoon', done: false, area: 'people' },
  ]

  /* ── money ── */
  const txns: Txn[] = []
  const add = (date: ISODate, amount: number, category: string, note: string, kind: Txn['kind'] = 'expense') =>
    txns.push({ id: uid(), date, amount: amt(amount), category, note, kind })
  for (let mBack = 3; mBack >= 0; mBack--) {
    const first = startOfMonth(addMonths(fromISO(today), -mBack))
    const n = getDaysInMonth(first)
    for (let dIdx = 1; dIdx <= n; dIdx++) {
      const date = iso(new Date(first.getFullYear(), first.getMonth(), dIdx))
      if (date > today) break
      const dow = fromISO(date).getDay()
      if (dIdx === 1) {
        add(date, 3500, 'home', 'Rent')
        add(date, 14000, 'Salary', 'Salary', 'income')
      }
      if (dIdx === 3) add(date, 750, 'health', 'Gym membership')
      if (dIdx === 5) add(date, 650, 'bills', 'Internet')
      if (dIdx === 9) add(date, 420, 'bills', 'Electricity')
      if (dIdx === 13) add(date, 250, 'bills', 'Phone credit')
      if (dIdx === 15) add(date, 8500, 'Freelance', 'Freelance project', 'income')
      if (dow === 5) add(date, 700 + Math.round(r() * 400), 'food', 'Groceries')
      if (r() < 0.5) add(date, 35 + Math.round(r() * 30), 'food', pick(['Coffee', 'Coffee', 'Juice']))
      if (r() < 0.42) add(date, 90 + Math.round(r() * 90), 'food', pick(['Koshari', 'Lunch out', 'Shawarma', 'Pizza slice']))
      if (dow !== 5 && r() < 0.6) add(date, 30 + Math.round(r() * 90), 'transport', pick(['Metro', 'Uber', 'Microbus', 'Uber']))
      if ((dow === 5 || dow === 4) && r() < 0.45) add(date, 150 + Math.round(r() * 350), 'fun', pick(['Cinema', 'Café with friends', 'Bowling']))
      if (r() < 0.07) add(date, 350 + Math.round(r() * 900), 'shopping', pick(['Clothes', 'Headphones', 'Books', 'Gift']))
      if (r() < 0.04) add(date, 90 + Math.round(r() * 220), 'health', 'Pharmacy')
    }
  }

  const monthly = (start: number, every: number, amount: number, count: number) =>
    Array.from({ length: count }, (_, i) => ({
      date: iso(addMonths(fromISO(today), -(start - i * every))).slice(0, 8) + '02',
      amount: amt(amount),
    })).filter((x) => x.date <= today)
  const jars: Jar[] = [
    { id: uid(), name: 'Emergency fund', target: amt(30000), tone: 1, deposits: [{ date: addDaysISO(today, -270), amount: amt(4000) }, ...monthly(8, 1, 2000, 9)] },
    {
      id: uid(),
      name: 'New laptop',
      target: amt(45000),
      tone: 7,
      deadline: `${year + 1}-06-30`,
      deposits: [{ date: addDaysISO(today, -125), amount: amt(3000) }, ...monthly(4, 1, 2500, 5)],
    },
    {
      id: uid(),
      name: 'Dahab trip',
      target: amt(9000),
      tone: 3,
      deadline: `${year + 1}-04-10`,
      deposits: [{ date: addDaysISO(today, -190), amount: amt(1500) }, ...monthly(5, 1, 1050, 6)],
    },
  ]

  /* ── goals ── */
  const step = (title: string, done = false) => ({ id: uid(), title, done })
  const goals: Goal[] = [
    {
      id: uid(),
      title: 'Run a 10K',
      area: 'health',
      created: addDaysISO(today, -120),
      deadline: `${year + 1}-04-15`,
      steps: [step('Run 3 km without stopping', true), step('Run 5 km', true), step('Run 8 km'), step('Race day')],
    },
    {
      id: uid(),
      title: 'Launch my own app',
      area: 'work',
      created: addDaysISO(today, -30),
      deadline: `${year + 1}-03-01`,
      steps: [step('Design the screens', true), step('Build the first version', true), step('Test with five friends'), step('Publish it')],
    },
    {
      id: uid(),
      title: 'Dahab with friends',
      area: 'fun',
      created: addDaysISO(today, -60),
      deadline: `${year + 1}-04-10`,
      steps: [step('Pick the dates', true), step('Book the bus'), step('Book a place to stay'), step('Make a packing list')],
    },
    {
      id: uid(),
      title: 'Call grandma every Friday',
      area: 'people',
      created: `${year}-01-01`,
      deadline: `${year}-12-31`,
      steps: [],
      metric: { current: 50, target: 52, unit: 'calls' },
    },
    {
      id: uid(),
      title: 'Finish the React course',
      area: 'growth',
      created: `${year}-10-01`,
      deadline: `${year + 1}-01-31`,
      steps: [],
      metric: { current: 34, target: 40, unit: 'lessons' },
    },
  ]

  /* ── books ── */
  const books: Book[] = BOOKS.map(([title, author, pages], i) => ({
    id: uid(),
    title,
    author,
    pages,
    page: pages,
    status: 'done' as const,
    tone: (i % 8) + 1,
    finished: `${year}-${String(Math.min(12, 1 + Math.floor((i * 11.5) / 11))).padStart(2, '0')}-${String(5 + ((i * 7) % 20)).padStart(2, '0')}`,
  }))
  books.push(
    { id: uid(), title: 'Sapiens', author: 'Yuval Noah Harari', pages: 443, page: 196, status: 'reading', tone: 3, started: addDaysISO(today, -16) },
    { id: uid(), title: 'The Pragmatic Programmer', author: 'Dave Thomas, Andrew Hunt', pages: 352, page: 0, status: 'next', tone: 1 },
    { id: uid(), title: 'Educated', author: 'Tara Westover', pages: 352, page: 0, status: 'next', tone: 5 },
    { id: uid(), title: 'Children of the Alley', author: 'Naguib Mahfouz', pages: 448, page: 0, status: 'next', tone: 6 },
  )

  return {
    ...base,
    onboarded: true,
    profile: {
      ...base.profile,
      birthday: base.profile.birthday ?? `${year - 24}-02-25`,
      heightCm: base.profile.heightCm ?? 175,
      weightKg: base.profile.weightKg ?? 72,
    },
    targets: { ...base.targets, budget: amt(18000), books: 12 },
    days,
    tasks,
    habits: DEMO_HABITS.map(({ p: _p, ...h }) => h),
    streaks: [
      { id: uid(), name: 'Sugar-free', since: addDaysISO(today, -12), best: 21, icon: 'cookie' },
      { id: uid(), name: 'No phone in bed', since: addDaysISO(today, -5), best: 18, icon: 'phone-off' },
      { id: uid(), name: 'No energy drinks', since: addDaysISO(today, -34), best: 34, icon: 'zap' },
    ],
    supplements: [
      { id: 's-d', name: 'Vitamin D', dose: '1000 IU', tone: 4 },
      { id: 's-omega', name: 'Omega-3', dose: '1 capsule', tone: 1 },
      { id: 's-mag', name: 'Magnesium', dose: '200 mg', tone: 7 },
      { id: 's-b12', name: 'B12', dose: '1 tablet', tone: 3 },
    ],
    categories: DEFAULT_CATEGORIES(),
    txns,
    jars,
    goals,
    books,
    timer: null,
  }
}

export const demoMonthLabel = (d: ISODate) => format(fromISO(d), 'MMMM')
