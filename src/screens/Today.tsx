import clsx from 'clsx'
import { format } from 'date-fns'
import {
  Annoyed,
  Check,
  Droplet,
  Footprints,
  Frown,
  Laugh,
  Meh,
  Moon,
  Pause,
  Play,
  Plus,
  Send,
  Smile,
  Sun,
  Sunset,
  Timer,
  Wallet,
  X,
} from 'lucide-react'
import { motion } from 'motion/react'
import { type FormEvent, type ReactNode, useState } from 'react'
import { Ring } from '../components/charts'
import { Bottle, Orb, SkyBand } from '../components/illustrations'
import { Button, Chip, Dot, IconButton, Odo, Panel, PanelHead, ProgressBar, Segmented, TextInput } from '../components/ui'
import {
  areaOf,
  briefing,
  dayOf,
  goalPace,
  habitStreak,
  lifeNumbers,
  medal,
  monthSummary,
  moodLabel,
  sleepStats,
  streakDays,
  sum,
  tone,
} from '../lib/calc'
import { fmtDay, iso, minToHHMM, nowMinutes, yearInfo } from '../lib/date'
import { duration, hours, money, num, pct, plural } from '../lib/format'
import { useNow } from '../lib/hooks'
import { Icon } from '../lib/icons'
import { type Answer, SUGGESTIONS, answer, detectIntent } from '../lib/insights'
import { greetingFor, skyAt } from '../lib/sun'
import { getTimerLeft, useStore, useUI } from '../store/useStore'
import type { DayPart, Mood } from '../store/types'

export const MOOD_ICONS = [Frown, Annoyed, Meh, Smile, Laugh]
const PARTS: { id: DayPart; label: string; range: string; Icon: typeof Sun }[] = [
  { id: 'morning', label: 'Morning', range: 'until 12:00', Icon: Sun },
  { id: 'afternoon', label: 'Afternoon', range: '12:00–17:00', Icon: Sunset },
  { id: 'evening', label: 'Evening', range: 'after 17:00', Icon: Moon },
]
const litresStr = (ml: number) => (ml / 1000).toFixed(2)

export default function Today() {
  const s = useStore()
  const now = useNow(30_000)
  const today = iso(now)
  const nowMin = nowMinutes(now)
  const sky = skyAt(now, s.profile.latitude)
  const brief = briefing(s, now)
  const y = yearInfo(today)
  const tasksDone = s.tasks.filter((t) => t.date === today && t.done).length

  const bandStats = [
    sky.isDay
      ? { label: 'Daylight left', value: duration(sky.sunset - nowMin) }
      : { label: 'Until sunrise', value: duration((sky.sunrise - nowMin + 1440) % 1440) },
    { label: `Of ${y.year} done`, value: pct(y.pct) },
    { label: 'Tasks done', value: `${tasksDone}/${brief.tasksTotal}` },
  ]

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:gap-5">
      <SkyBand now={now} latitude={s.profile.latitude} className="lg:col-span-12">
        <div className="flex min-h-[300px] flex-col justify-between gap-6 p-5 sm:min-h-[330px] sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div className="max-w-[38rem]">
              <p className="text-[13px] text-white/80">{fmtDay(today)}</p>
              <h1 className="display mt-2 text-[44px] sm:text-[64px]">
                {greetingFor(now)}
                {s.profile.name ? `, ${s.profile.name}` : ''}
              </h1>
              <p className="mt-3 max-w-[32rem] text-[15px] leading-snug text-white/90">{brief.text}</p>
            </div>
            <div className="hidden shrink-0 text-right sm:block">
              <p className="display num text-[46px] leading-none">{format(now, 'HH:mm')}</p>
              <p className="mt-1.5 text-[12.5px] text-white/75">
                {sky.isDay ? `Sunset around ${minToHHMM(sky.sunset)}` : `Sunrise around ${minToHHMM(sky.sunrise)}`}
              </p>
            </div>
          </div>
          <dl className="grid max-w-[600px] grid-cols-3 overflow-hidden rounded-2xl border border-white/15 bg-[rgb(6_10_30/0.28)] backdrop-blur-md">
            {bandStats.map((st, i) => (
              <div key={st.label} className={clsx('px-3 py-2.5 sm:px-4', i && 'border-l border-white/12')}>
                <dt className="truncate text-[11.5px] text-white/75">{st.label}</dt>
                <dd className="display mt-1 text-[24px] leading-none sm:text-[30px]">{st.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </SkyBand>

      <QuickLog today={today} className="lg:col-span-12" />
      <YourDay today={today} nowMin={nowMin} className="lg:col-span-7 lg:row-span-2" />
      <AskTally className="lg:col-span-5" />
      <HabitsToday today={today} className="lg:col-span-5" />
      <LifeStrip today={today} now={now} className="lg:col-span-12" />
    </div>
  )
}

/* ───────── tap to log ───────── */
function Tile({ label, icon, children, className }: { label: string; icon: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={clsx('panel flex min-w-[176px] snap-start flex-col gap-3 rounded-[20px] p-4 sm:min-w-0', className)}>
      <p className="flex items-center gap-1.5 text-[12.5px] text-ink-2">
        <span className="text-ink-3">{icon}</span>
        {label}
      </p>
      {children}
    </div>
  )
}

function QuickLog({ today, className }: { today: string; className?: string }) {
  const s = useStore()
  const openSheet = useUI((u) => u.openSheet)
  const day = dayOf(s, today)
  const t = s.targets
  const [editSteps, setEditSteps] = useState<string | null>(null)
  const timer = s.timer
  const tick = useNow(1000, !!timer)
  void tick
  const left = timer ? Math.max(0, getTimerLeft(timer)) : 0
  const ms = monthSummary(s, today, today)
  const spentToday = sum(s.txns.filter((x) => x.date === today && x.kind === 'expense').map((x) => x.amount))
  const shareToday = ms.daysLeft ? (ms.budget - (ms.spent - spentToday)) / ms.daysLeft : 0
  const leftToday = shareToday - spentToday
  const cur = s.profile.currency

  return (
    <div className={clsx('no-scrollbar -mx-3.5 flex snap-x gap-3 overflow-x-auto px-3.5 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-5', className)}>
      <Tile label="Water" icon={<Droplet size={14} />}>
        <div className="flex items-end gap-3">
          <Bottle pct={day.water / t.water} className="w-[30px]" />
          <div>
            <p className="display text-[34px] text-ink">
              <Odo value={litresStr(day.water)} />
              <span className="ml-1 text-[20px] text-ink-2">L</span>
            </p>
            <p className="text-[12px] text-ink-3">of {(t.water / 1000).toFixed(1)} L</p>
          </div>
        </div>
        <Button size="sm" onClick={() => s.addWater(250)} aria-label="Add a glass of water, 250 millilitres">
          <Plus size={14} /> 250 ml
        </Button>
      </Tile>

      <Tile label="Steps" icon={<Footprints size={14} />}>
        {editSteps == null ? (
          <>
            <p className="display text-[34px] text-ink">
              <Odo value={num(day.steps)} />
            </p>
            <ProgressBar value={day.steps / t.steps} height={6} label="Steps towards your goal" />
            <div className="flex gap-1.5">
              <Button size="sm" className="flex-1" onClick={() => s.addSteps(1000)}>
                <Plus size={14} /> 1,000
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditSteps(String(day.steps))}>
                Edit
              </Button>
            </div>
          </>
        ) : (
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              s.setSteps(Number(editSteps) || 0)
              setEditSteps(null)
            }}
          >
            <TextInput autoFocus inputMode="numeric" value={editSteps} onChange={(e) => setEditSteps(e.target.value.replace(/\D/g, ''))} aria-label="Steps today" />
            <div className="flex gap-1.5">
              <Button size="sm" variant="accent" type="submit" className="flex-1">
                Save
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditSteps(null)}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </Tile>

      <Tile label="Mood" icon={<Smile size={14} />}>
        <p className="display text-[34px] text-ink">{day.mood ? moodLabel(day.mood) : 'How are you?'}</p>
        <div className="flex justify-between gap-1">
          {MOOD_ICONS.map((F, i) => {
            const v = (i + 1) as Mood
            const on = day.mood === v
            return (
              <button
                key={v}
                type="button"
                aria-label={moodLabel(v)}
                aria-pressed={on}
                onClick={() => s.setMood(today, on ? undefined : v)}
                className={clsx('grid size-9 place-items-center rounded-full border transition active:scale-90', on ? 'border-transparent' : 'border-line text-ink-2 hover:text-ink')}
                style={on ? { background: `var(--mood-${v})`, color: `var(--mood-ink-${v})` } : undefined}
              >
                <F size={18} />
              </button>
            )
          })}
        </div>
      </Tile>

      <Tile label="Spent today" icon={<Wallet size={14} />}>
        <p className="display text-[34px] text-ink">
          <Odo value={money(spentToday, cur)} />
        </p>
        <p className="-mt-2 text-[12px] text-ink-3">
          {ms.daysLeft
            ? leftToday >= 0
              ? `${money(leftToday, cur)} left of today’s share`
              : `${money(-leftToday, cur)} over today’s share`
            : 'No budget set'}
        </p>
        <Button size="sm" onClick={() => openSheet('txn')}>
          <Plus size={14} /> Add spending
        </Button>
      </Tile>

      <Tile label="Focus" icon={<Timer size={14} />} className="sm:col-span-2 lg:col-span-1">
        {timer ? (
          <>
            <p className="display num text-[34px] text-ink">
              {String(Math.floor(left / 60000)).padStart(2, '0')}:{String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}
            </p>
            <p className="-mt-2 text-[12px] text-ink-3">{timer.pausedLeft != null ? 'Paused' : 'Until your break'}</p>
            <Button size="sm" onClick={() => (timer.pausedLeft != null ? s.resumeTimer() : s.pauseTimer())}>
              {timer.pausedLeft != null ? <Play size={14} /> : <Pause size={14} />}
              {timer.pausedLeft != null ? 'Resume' : 'Pause'}
            </Button>
          </>
        ) : (
          <>
            <p className="display text-[34px] text-ink">{duration(day.focus)}</p>
            <p className="-mt-2 text-[12px] text-ink-3">
              {plural(day.sessions, 'session')} today, goal {duration(t.focus)}
            </p>
            <Button size="sm" variant="accent" onClick={() => s.startTimer(25)}>
              <Play size={14} /> Start 25 min
            </Button>
          </>
        )}
      </Tile>
    </div>
  )
}

/* ───────── tasks ───────── */
function YourDay({ today, nowMin, className }: { today: string; nowMin: number; className?: string }) {
  const allTasks = useStore((s) => s.tasks)
  const { toggleTask, removeTask, addTask } = useStore.getState()
  const tasks = allTasks.filter((t) => t.date === today)
  const done = tasks.filter((t) => t.done).length
  const current: DayPart = nowMin < 12 * 60 ? 'morning' : nowMin < 17 * 60 ? 'afternoon' : 'evening'
  const [title, setTitle] = useState('')
  const [part, setPart] = useState<DayPart>(current)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    addTask({ title: title.trim(), part, date: today })
    setTitle('')
  }
  return (
    <Panel className={clsx('flex flex-col', className)}>
      <PanelHead
        title="Your day"
        sub={tasks.length ? `${done} of ${plural(tasks.length, 'task')} done` : 'Plan a few things for today.'}
        action={
          <Ring value={tasks.length ? done / tasks.length : 0} size={46} stroke={5} label={`${done} of ${tasks.length} tasks done`}>
            <span className="num text-[11px] font-semibold text-ink">{tasks.length ? pct(done / tasks.length) : '–'}</span>
          </Ring>
        }
      />
      <div className="mb-5 space-y-4">
        {PARTS.map((p) => {
          const list = tasks.filter((t) => t.part === p.id)
          return (
            <div key={p.id}>
              <p className={clsx('mb-1 flex items-center gap-2 text-[13px]', p.id === current ? 'font-medium text-accent-text' : 'text-ink-2')}>
                <p.Icon size={15} />
                {p.label}
                <span className="font-normal text-ink-3">{p.range}</span>
              </p>
              {list.length ? (
                <ul>
                  {list.map((t) => (
                    <li key={t.id} className="group flex items-center gap-3 rounded-xl py-1.5 pl-0.5">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={t.done}
                        aria-label={t.title}
                        onClick={() => toggleTask(t.id)}
                        className={clsx(
                          'grid size-[22px] shrink-0 place-items-center rounded-full border-2 transition active:scale-90',
                          t.done ? 'border-accent bg-accent text-on-accent' : 'border-line-2 hover:border-accent',
                        )}
                      >
                        {t.done && <Check size={13} strokeWidth={3} />}
                      </button>
                      <span className={clsx('min-w-0 flex-1 text-[14.5px] leading-snug', t.done ? 'text-ink-3 line-through' : 'text-ink')}>{t.title}</span>
                      {t.area && <Dot color={tone(areaOf(t.area).tone)} />}
                      <IconButton label={`Remove “${t.title}”`} className="size-7 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100" onClick={() => removeTask(t.id)}>
                        <X size={14} />
                      </IconButton>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="pl-6 text-[13px] text-ink-3">Nothing planned.</p>
              )}
            </div>
          )
        })}
      </div>
      <form className="mt-auto flex flex-col gap-2 border-t border-line pt-4 xl:flex-row" onSubmit={submit}>
        <TextInput value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a task" aria-label="New task" className="xl:flex-1" />
        <div className="flex gap-2">
          <Segmented
            label="Part of the day"
            value={part}
            onChange={setPart}
            options={PARTS.map((p) => ({ value: p.id, label: p.label }))}
            className="flex-1"
          />
          <Button type="submit" variant="accent" disabled={!title.trim()} className="h-10">
            Add
          </Button>
        </div>
      </form>
    </Panel>
  )
}

/* ───────── Ask Tally ───────── */
function AskTally({ className }: { className?: string }) {
  const [q, setQ] = useState('')
  const [thinking, setThinking] = useState(false)
  const [reply, setReply] = useState<(Answer & { id: number }) | null>(null)
  const ask = (intent: ReturnType<typeof detectIntent>) => {
    setThinking(true)
    window.setTimeout(() => {
      const data = useStore.getState()
      setReply(
        intent
          ? { ...answer(data, intent), id: Date.now() }
          : {
              id: Date.now(),
              title: 'I can answer these',
              lines: ['Ask about your day, money, goals, sleep, mood or your life in numbers. Or tap a suggestion below.'],
            },
      )
      setThinking(false)
    }, 420)
  }
  return (
    <Panel className={className}>
      <div className="mb-4 flex items-center gap-3">
        <Orb thinking={thinking} />
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-ink">Ask Tally</h2>
          <p className="text-[13px] leading-snug text-ink-2">Answers come from what you’ve logged, on this device.</p>
        </div>
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!q.trim()) return
          ask(detectIntent(q))
          setQ('')
        }}
      >
        <TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="How much can I spend today?" aria-label="Ask Tally" className="flex-1" />
        <IconButton label="Ask" type="submit" className="size-11 bg-accent text-on-accent hover:bg-accent hover:text-on-accent">
          <Send size={17} />
        </IconButton>
      </form>
      <div className="no-scrollbar -mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible">
        {SUGGESTIONS.map((sg) => (
          <Chip key={sg.intent} onClick={() => ask(sg.intent)}>
            {sg.label}
          </Chip>
        ))}
      </div>
      {reply && (
        <motion.div key={reply.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="well mt-3 rounded-2xl p-4" aria-live="polite">
          <p className="text-[12.5px] text-ink-2">{reply.title}</p>
          <ul className="mt-1.5 space-y-1.5 text-[14.5px] leading-snug text-ink">
            {reply.lines.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ul>
        </motion.div>
      )}
    </Panel>
  )
}

/* ───────── habits ───────── */
function HabitsToday({ today, className }: { today: string; className?: string }) {
  const s = useStore()
  const day = dayOf(s, today)
  const done = s.habits.filter((h) => day.habits.includes(h.id)).length
  return (
    <Panel className={className}>
      <PanelHead
        title="Habits"
        sub={s.habits.length ? `${done} of ${s.habits.length} done today` : 'Add habits in Me to track them here.'}
        action={
          <a href="#me" className="text-[13px] text-ink-2 hover:text-ink">
            Edit
          </a>
        }
      />
      <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
        {s.habits.map((h) => {
          const on = day.habits.includes(h.id)
          const streak = habitStreak(s, h.id, today)
          const area = areaOf(h.area)
          return (
            <button
              key={h.id}
              type="button"
              aria-pressed={on}
              onClick={() => s.toggleHabit(today, h.id)}
              className={clsx(
                'flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition active:scale-[0.98]',
                on
                  ? 'border-[color-mix(in_oklab,var(--accent)_45%,transparent)] bg-[color-mix(in_oklab,var(--accent)_14%,transparent)]'
                  : 'well hover:border-line-2',
              )}
            >
              <span
                className="grid size-8 shrink-0 place-items-center rounded-full"
                style={{ background: `color-mix(in oklab, ${tone(area.tone)} 22%, transparent)`, color: tone(area.tone) }}
              >
                <Icon name={h.icon} size={16} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 block text-[13.5px] leading-tight text-ink">{h.name}</span>
                <span className="block text-[11.5px] text-ink-3">{streak > 1 ? `${streak}-day streak` : area.name}</span>
              </span>
              <span
                className={clsx('grid size-5 shrink-0 place-items-center rounded-full border transition', on ? 'border-accent bg-accent text-on-accent' : 'border-line-2')}
                aria-hidden
              >
                {on && <Check size={12} strokeWidth={3} />}
              </span>
            </button>
          )
        })}
      </div>
    </Panel>
  )
}

/* ───────── cross-domain numbers ───────── */
function LifeStrip({ today, now, className }: { today: string; now: Date; className?: string }) {
  const s = useStore()
  const cur = s.profile.currency
  const y = yearInfo(today)
  const life = lifeNumbers(s, today)
  const ms = monthSummary(s, today, today)
  const paces = s.goals.map((g) => goalPace(g, today).status)
  const onTrack = paces.filter((p) => p !== 'behind' && p !== 'overdue').length
  const best = [...s.streaks].sort((a, b) => streakDays(b, today) - streakDays(a, today))[0]
  const sl = sleepStats(s, today)
  const items: { label: string; value: string; sub: ReactNode }[] = [
    life
      ? {
          label: 'Days alive',
          value: num(life.daysAlive),
          sub: life.nextBirthday === 0 ? 'Happy birthday!' : `Turning ${life.turning} in ${plural(life.nextBirthday, 'day')}`,
        }
      : {
          label: 'Days alive',
          value: '–',
          sub: (
            <a className="underline" href="#me">
              Add your birthday
            </a>
          ),
        },
    { label: `Weeks left in ${y.year}`, value: String(y.weeksLeft), sub: `Day ${y.dayOfYear} of ${y.daysInYear}` },
    { label: 'Yours to spend a day', value: money(ms.perDay, cur), sub: `For the rest of ${format(now, 'MMMM')}` },
    {
      label: 'Goals on track',
      value: s.goals.length ? `${onTrack} of ${s.goals.length}` : '–',
      sub: s.goals.length - onTrack ? `${s.goals.length - onTrack} behind pace` : s.goals.length ? 'None behind' : 'Add one in Goals',
    },
    best
      ? (() => {
          const d = streakDays(best, today)
          const m = medal(d)
          return { label: best.name, value: plural(d, 'day'), sub: m.next ? `${plural(m.toNext, 'day')} to the ${m.nextName} medal` : 'Top medal reached' }
        })()
      : { label: 'Days without', value: '–', sub: 'Start a streak in Health' },
    {
      label: 'Sleep, 7-day average',
      value: sl.avg != null ? hours(sl.avg) : '–',
      sub: sl.debt > 0.25 ? `${hours(sl.debt)} short this week` : 'On target',
    },
  ]
  return (
    <Panel className={className}>
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="display text-[30px] text-ink sm:text-[34px]">Your life, counted</h2>
        <a href="#me" className="shrink-0 text-[13px] text-ink-2 hover:text-ink">
          More numbers
        </a>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 xl:grid-cols-6">
        {items.map((it) => (
          <div key={it.label} className="min-w-0 border-l-2 border-line pl-3">
            <dt className="truncate text-[12.5px] text-ink-2">{it.label}</dt>
            <dd className="display mt-1 text-[28px] text-ink">{it.value}</dd>
            <dd className="mt-1 text-[12px] leading-snug text-ink-3">{it.sub}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  )
}
