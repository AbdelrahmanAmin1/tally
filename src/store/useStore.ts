import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { emptyDay, streakDays } from '../lib/calc'
import { guessWeekStart, todayISO } from '../lib/date'
import { DEFAULT_CATEGORIES, STARTER_HABITS, buildDemo } from '../lib/demo'
import { safeStorage, uid } from '../lib/storage'
import type {
  Book,
  Category,
  Data,
  DayLog,
  Goal,
  Habit,
  ISODate,
  Jar,
  Meal,
  Profile,
  Settings,
  Streak,
  Supplement,
  Targets,
  Task,
  Txn,
} from './types'

function guessCurrency() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
    if (tz.includes('Cairo')) return 'EGP'
    if (tz.includes('Riyadh')) return 'SAR'
    if (tz.includes('Dubai')) return 'AED'
    if (tz.includes('Qatar')) return 'QAR'
    if (tz.includes('Kuwait')) return 'KWD'
    if (tz.includes('London')) return 'GBP'
    if (tz.startsWith('Europe/')) return 'EUR'
    if (tz.startsWith('America/')) return 'USD'
  } catch {
    /* ignore */
  }
  return 'EGP'
}

export const DEFAULT_TARGETS: Targets = {
  water: 2500,
  steps: 8000,
  sleep: 8,
  kcal: 2300,
  protein: 130,
  carbs: 260,
  fat: 75,
  focus: 120,
  pages: 20,
  books: 12,
  budget: 18000,
  workouts: 3,
}

export const initialData = (): Data => ({
  version: 1,
  onboarded: false,
  profile: {
    name: '',
    currency: guessCurrency(),
    activity: 1.4,
    latitude: 30,
    weekStart: guessWeekStart(),
  },
  targets: { ...DEFAULT_TARGETS },
  settings: { theme: 'golden', mode: 'dark', nav: 'sidebar', collapsed: false },
  days: {},
  tasks: [],
  habits: [],
  streaks: [],
  supplements: [],
  categories: DEFAULT_CATEGORIES(),
  txns: [],
  jars: [],
  goals: [],
  books: [],
  timer: null,
})

const DATA_KEYS = Object.keys(initialData()) as (keyof Data)[]
export const pickData = (s: Data): Data => Object.fromEntries(DATA_KEYS.map((k) => [k, s[k]])) as unknown as Data

interface Actions {
  finishOnboarding: (name: string, currency: string, demo: boolean) => void
  loadDemo: () => void
  resetAll: () => void
  importData: (d: Data) => void
  setProfile: (p: Partial<Profile>) => void
  setTargets: (t: Partial<Targets>) => void
  setSettings: (s: Partial<Settings>) => void
  updateDay: (date: ISODate, fn: (d: DayLog) => DayLog) => void
  addWater: (ml: number, date?: ISODate) => void
  addSteps: (n: number, date?: ISODate) => void
  setSteps: (n: number, date?: ISODate) => void
  setSleep: (date: ISODate, bed: string, wake: string) => void
  setMood: (date: ISODate, mood: DayLog['mood'], note?: string) => void
  setEnergy: (date: ISODate, energy: number) => void
  addMeal: (date: ISODate, meal: Omit<Meal, 'id'>) => void
  removeMeal: (date: ISODate, id: string) => void
  toggleSupp: (date: ISODate, id: string) => void
  toggleHabit: (date: ISODate, id: string) => void
  addPages: (n: number, date?: ISODate) => void
  setWorkout: (date: ISODate, name?: string) => void
  addTask: (t: Omit<Task, 'id' | 'done'>) => void
  toggleTask: (id: string) => void
  removeTask: (id: string) => void
  addHabit: (h: Omit<Habit, 'id'>) => void
  removeHabit: (id: string) => void
  addSupplement: (s: Omit<Supplement, 'id'>) => void
  removeSupplement: (id: string) => void
  addStreak: (s: Omit<Streak, 'id' | 'best'>) => void
  resetStreak: (id: string) => void
  removeStreak: (id: string) => void
  addCategory: (c: Omit<Category, 'id'>) => void
  removeCategory: (id: string) => void
  addTxn: (t: Omit<Txn, 'id'>) => void
  removeTxn: (id: string) => void
  addJar: (j: Omit<Jar, 'id'>) => void
  removeJar: (id: string) => void
  deposit: (jarId: string, amount: number) => void
  addGoal: (g: Omit<Goal, 'id' | 'created'>) => void
  removeGoal: (id: string) => void
  toggleStep: (goalId: string, stepId: string) => void
  setMetric: (goalId: string, current: number) => void
  addBook: (b: Omit<Book, 'id'>) => void
  removeBook: (id: string) => void
  startBook: (id: string) => void
  finishBook: (id: string) => void
  setBookPage: (id: string, page: number) => void
  startTimer: (minutes: number) => void
  pauseTimer: () => void
  resumeTimer: () => void
  stopTimer: (keepMinutes: boolean) => void
  finishTimer: () => void
}

export type Store = Data & Actions

const withDay = (s: Data, date: ISODate, fn: (d: DayLog) => DayLog) => ({
  days: { ...s.days, [date]: fn(s.days[date] ? { ...s.days[date] } : emptyDay()) },
})

const timerLeft = (t: NonNullable<Data['timer']>) => t.pausedLeft ?? t.startedAt + t.minutes * 60000 - Date.now()

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...initialData(),

      finishOnboarding: (name, currency, demo) =>
        set((s) => {
          const base: Data = { ...pickData(s), profile: { ...s.profile, name: name.trim(), currency } }
          if (demo) return buildDemo(base, todayISO())
          return { ...base, onboarded: true, habits: STARTER_HABITS() }
        }),
      loadDemo: () => set((s) => buildDemo({ ...initialData(), profile: s.profile, settings: s.settings }, todayISO())),
      resetAll: () => set(() => initialData()),
      importData: (d) => set(() => ({ ...initialData(), ...d, onboarded: true })),

      setProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),
      setTargets: (t) => set((s) => ({ targets: { ...s.targets, ...t } })),
      setSettings: (st) => set((s) => ({ settings: { ...s.settings, ...st } })),

      updateDay: (date, fn) => set((s) => withDay(s, date, fn)),
      addWater: (ml, date = todayISO()) => set((s) => withDay(s, date, (d) => ({ ...d, water: Math.max(0, d.water + ml) }))),
      addSteps: (n, date = todayISO()) => set((s) => withDay(s, date, (d) => ({ ...d, steps: Math.max(0, d.steps + n) }))),
      setSteps: (n, date = todayISO()) => set((s) => withDay(s, date, (d) => ({ ...d, steps: Math.max(0, Math.round(n)) }))),
      setSleep: (date, bed, wake) => set((s) => withDay(s, date, (d) => ({ ...d, sleep: { bed, wake } }))),
      setMood: (date, mood, note) =>
        set((s) => withDay(s, date, (d) => ({ ...d, mood, note: note === undefined ? d.note : note || undefined }))),
      setEnergy: (date, energy) => set((s) => withDay(s, date, (d) => ({ ...d, energy }))),
      addMeal: (date, meal) => set((s) => withDay(s, date, (d) => ({ ...d, meals: [...d.meals, { ...meal, id: uid() }] }))),
      removeMeal: (date, id) => set((s) => withDay(s, date, (d) => ({ ...d, meals: d.meals.filter((m) => m.id !== id) }))),
      toggleSupp: (date, id) =>
        set((s) =>
          withDay(s, date, (d) => ({ ...d, supps: d.supps.includes(id) ? d.supps.filter((x) => x !== id) : [...d.supps, id] })),
        ),
      toggleHabit: (date, id) =>
        set((s) =>
          withDay(s, date, (d) => ({ ...d, habits: d.habits.includes(id) ? d.habits.filter((x) => x !== id) : [...d.habits, id] })),
        ),
      addPages: (n, date = todayISO()) =>
        set((s) => {
          const reading = s.books.find((b) => b.status === 'reading')
          const before = reading ? reading.page : 0
          const after = reading ? Math.min(reading.pages, Math.max(0, before + n)) : 0
          const delta = reading ? after - before : n
          return {
            ...withDay(s, date, (d) => ({ ...d, pages: Math.max(0, d.pages + delta) })),
            books: reading ? s.books.map((b) => (b.id === reading.id ? { ...b, page: after } : b)) : s.books,
          }
        }),
      setWorkout: (date, name) => set((s) => withDay(s, date, (d) => ({ ...d, workout: name }))),

      addTask: (t) => set((s) => ({ tasks: [...s.tasks, { ...t, id: uid(), done: false }] })),
      toggleTask: (id) => set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) })),
      removeTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),

      addHabit: (h) => set((s) => ({ habits: [...s.habits, { ...h, id: uid() }] })),
      removeHabit: (id) => set((s) => ({ habits: s.habits.filter((h) => h.id !== id) })),
      addSupplement: (x) => set((s) => ({ supplements: [...s.supplements, { ...x, id: uid() }] })),
      removeSupplement: (id) => set((s) => ({ supplements: s.supplements.filter((x) => x.id !== id) })),
      addStreak: (x) => set((s) => ({ streaks: [...s.streaks, { ...x, id: uid(), best: 0 }] })),
      resetStreak: (id) =>
        set((s) => {
          const today = todayISO()
          return {
            streaks: s.streaks.map((x) => (x.id === id ? { ...x, best: Math.max(x.best, streakDays(x, today)), since: today } : x)),
          }
        }),
      removeStreak: (id) => set((s) => ({ streaks: s.streaks.filter((x) => x.id !== id) })),

      addCategory: (c) => set((s) => ({ categories: [...s.categories, { ...c, id: uid() }] })),
      removeCategory: (id) => set((s) => ({ categories: s.categories.filter((c) => c.id !== id) })),
      addTxn: (t) => set((s) => ({ txns: [...s.txns, { ...t, id: uid() }] })),
      removeTxn: (id) => set((s) => ({ txns: s.txns.filter((t) => t.id !== id) })),
      addJar: (j) => set((s) => ({ jars: [...s.jars, { ...j, id: uid() }] })),
      removeJar: (id) => set((s) => ({ jars: s.jars.filter((j) => j.id !== id) })),
      deposit: (jarId, amount) =>
        set((s) => ({
          jars: s.jars.map((j) => (j.id === jarId ? { ...j, deposits: [...j.deposits, { date: todayISO(), amount }] } : j)),
        })),

      addGoal: (g) => set((s) => ({ goals: [...s.goals, { ...g, id: uid(), created: todayISO() }] })),
      removeGoal: (id) => set((s) => ({ goals: s.goals.filter((g) => g.id !== id) })),
      toggleStep: (goalId, stepId) =>
        set((s) => ({
          goals: s.goals.map((g) =>
            g.id === goalId ? { ...g, steps: g.steps.map((st) => (st.id === stepId ? { ...st, done: !st.done } : st)) } : g,
          ),
        })),
      setMetric: (goalId, current) =>
        set((s) => ({
          goals: s.goals.map((g) =>
            g.id === goalId && g.metric ? { ...g, metric: { ...g.metric, current: Math.max(0, current) } } : g,
          ),
        })),

      addBook: (b) => set((s) => ({ books: [...s.books, { ...b, id: uid() }] })),
      removeBook: (id) => set((s) => ({ books: s.books.filter((b) => b.id !== id) })),
      startBook: (id) =>
        set((s) => ({
          books: s.books.map((b) =>
            b.id === id
              ? { ...b, status: 'reading', started: todayISO() }
              : b.status === 'reading'
                ? { ...b, status: 'next' }
                : b,
          ),
        })),
      finishBook: (id) =>
        set((s) => ({
          books: s.books.map((b) => (b.id === id ? { ...b, status: 'done', page: b.pages, finished: todayISO() } : b)),
        })),
      setBookPage: (id, page) =>
        set((s) => ({ books: s.books.map((b) => (b.id === id ? { ...b, page: Math.max(0, Math.min(b.pages, page)) } : b)) })),

      startTimer: (minutes) => set(() => ({ timer: { startedAt: Date.now(), minutes } })),
      pauseTimer: () =>
        set((s) => (s.timer && s.timer.pausedLeft == null ? { timer: { ...s.timer, pausedLeft: timerLeft(s.timer) } } : {})),
      resumeTimer: () =>
        set((s) =>
          s.timer && s.timer.pausedLeft != null
            ? { timer: { startedAt: Date.now() - (s.timer.minutes * 60000 - s.timer.pausedLeft), minutes: s.timer.minutes } }
            : {},
        ),
      stopTimer: (keep) => {
        const t = get().timer
        if (!t) return
        const elapsed = Math.floor((t.minutes * 60000 - Math.max(0, timerLeft(t))) / 60000)
        set((s) => ({
          timer: null,
          ...(keep && elapsed > 0 ? withDay(s, todayISO(), (d) => ({ ...d, focus: d.focus + elapsed })) : {}),
        }))
      },
      finishTimer: () => {
        const t = get().timer
        if (!t) return
        set((s) => ({
          timer: null,
          ...withDay(s, todayISO(), (d) => ({ ...d, focus: d.focus + t.minutes, sessions: d.sessions + 1 })),
        }))
      },
    }),
    {
      name: 'tally-v1',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => pickData(s),
    },
  ),
)

export const getTimerLeft = timerLeft

/* ───────── ephemeral UI state (not saved) ───────── */
export type SheetKind = 'meal' | 'txn' | 'goal' | 'jar' | 'book' | 'habit' | 'streak' | 'supplement' | 'category' | 'day'
interface UI {
  toast: { id: number; text: string } | null
  showToast: (text: string) => void
  sheet: { kind: SheetKind; arg?: string } | null
  openSheet: (kind: SheetKind, arg?: string) => void
  closeSheet: () => void
}
export const useUI = create<UI>()((set) => ({
  toast: null,
  showToast: (text) => set({ toast: { id: Date.now(), text } }),
  sheet: null,
  openSheet: (kind, arg) => set({ sheet: { kind, arg } }),
  closeSheet: () => set({ sheet: null }),
}))
