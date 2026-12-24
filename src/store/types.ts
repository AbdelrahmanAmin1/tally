export type ISODate = string // yyyy-MM-dd, local time

export type AreaId = 'health' | 'mind' | 'money' | 'work' | 'people' | 'fun' | 'growth'
export type DayPart = 'morning' | 'afternoon' | 'evening'
export type ThemeId =
  | 'golden'
  | 'aurora'
  | 'twilight'
  | 'bluehour'
  | 'rose'
  | 'mars'
  | 'lagoon'
  | 'meadow'
  | 'saffron'
  | 'moonstone'
export type Mode = 'dark' | 'light' | 'auto'
export type NavStyle = 'sidebar' | 'dock'
export type Mood = 1 | 2 | 3 | 4 | 5
export type WeekStart = 0 | 1 | 6

export interface Meal {
  id: string
  name: string
  kcal: number
  protein: number
  carbs: number
  fat: number
  time: string // HH:mm
}

/** Everything logged for one calendar day. */
export interface DayLog {
  water: number // ml
  steps: number
  /** The night that ended on this morning. */
  sleep?: { bed: string; wake: string } // HH:mm
  mood?: Mood
  note?: string
  energy?: number // 0–100
  meals: Meal[]
  supps: string[] // supplement ids taken
  habits: string[] // habit ids done
  focus: number // minutes
  sessions: number // finished focus sessions
  pages: number // pages read
  workout?: string // name of the workout, if one was done
}

export interface Task {
  id: string
  title: string
  date: ISODate
  part: DayPart
  done: boolean
  area?: AreaId
}

export interface Habit {
  id: string
  name: string
  area: AreaId
  icon: string
}

/** "Days without" — counts up from the day you started. */
export interface Streak {
  id: string
  name: string
  since: ISODate
  best: number
  icon: string
}

export interface Supplement {
  id: string
  name: string
  dose: string
  tone: number // 1–8 categorical slot
}

export interface Category {
  id: string
  name: string
  tone: number
  icon: string
}

export interface Txn {
  id: string
  date: ISODate
  amount: number // always positive
  kind: 'expense' | 'income'
  category: string // category id for expenses, free label for income
  note?: string
}

export interface Deposit {
  date: ISODate
  amount: number
}

export interface Jar {
  id: string
  name: string
  target: number
  deposits: Deposit[]
  deadline?: ISODate
  tone: number
}

export interface GoalStep {
  id: string
  title: string
  done: boolean
}

export interface Goal {
  id: string
  title: string
  area: AreaId
  created: ISODate
  deadline: ISODate
  steps: GoalStep[]
  /** Optional number to grow towards, e.g. 38 of 52 calls. Wins over steps for progress. */
  metric?: { current: number; target: number; unit: string }
}

export interface Book {
  id: string
  title: string
  author: string
  pages: number
  page: number
  status: 'reading' | 'done' | 'next'
  tone: number
  started?: ISODate
  finished?: ISODate
}

export interface Profile {
  name: string
  birthday?: ISODate
  currency: string
  heightCm?: number
  weightKg?: number
  sex?: 'female' | 'male'
  activity: number // 1.2 – 1.9
  latitude: number
  weekStart: WeekStart
}

export interface Targets {
  water: number // ml / day
  steps: number
  sleep: number // hours
  kcal: number
  protein: number // g
  carbs: number
  fat: number
  focus: number // minutes / day
  pages: number // per day
  books: number // per year
  budget: number // per month
  workouts: number // per week
}

export interface Settings {
  theme: ThemeId
  mode: Mode
  nav: NavStyle
  collapsed: boolean
}

export interface FocusTimer {
  startedAt: number // epoch ms
  minutes: number
  pausedLeft?: number // ms left when paused
}

export interface Data {
  version: number
  onboarded: boolean
  profile: Profile
  targets: Targets
  settings: Settings
  days: Record<ISODate, DayLog>
  tasks: Task[]
  habits: Habit[]
  streaks: Streak[]
  supplements: Supplement[]
  categories: Category[]
  txns: Txn[]
  jars: Jar[]
  goals: Goal[]
  books: Book[]
  timer: FocusTimer | null
}
