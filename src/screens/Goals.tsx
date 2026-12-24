import clsx from 'clsx'
import { Check, Minus, Plus } from 'lucide-react'
import { Wheel } from '../components/charts'
import { Mountain, WeekStrip } from '../components/illustrations'
import { Button, ConfirmButton, Dot, IconButton, Odo, Panel, PanelHead, ProgressBar, ScreenHeader, StatusPill } from '../components/ui'
import { areaOf, goalPace, goalProgress, lifeBalance, mean, tone } from '../lib/calc'
import { fmtDay, iso, yearInfo } from '../lib/date'
import { num, pct, plural } from '../lib/format'
import { useMediaQuery, useNow } from '../lib/hooks'
import { useStore, useUI } from '../store/useStore'
import type { Goal } from '../store/types'

const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']

export default function Goals() {
  const s = useStore()
  const now = useNow(60_000)
  const today = iso(now)
  const y = yearInfo(today)
  const openSheet = useUI((u) => u.openSheet)
  const goals = s.goals.map((g) => ({ g, p: goalPace(g, today) }))
  const overall = goals.length ? mean(goals.map((x) => x.p.progress)) : 0
  const balance = lifeBalance(s, today)
  const wide = useMediaQuery('(min-width: 640px)')
  const scored = balance.filter((b) => b.score != null) as (typeof balance[number] & { score: number })[]
  const strong = [...scored].sort((a, b) => b.score - a.score)[0]
  const weak = [...scored].sort((a, b) => a.score - b.score)[0]

  return (
    <div>
      <ScreenHeader
        title="Goals"
        sub={`Week ${y.week} of ${y.weeksInYear}, with ${plural(y.daysLeft, 'day')} left in ${y.year}.`}
        action={
          <Button variant="accent" onClick={() => openSheet('goal')}>
            <Plus size={16} /> New goal
          </Button>
        }
      />
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:gap-5">
        <Panel className="lg:col-span-12">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-ink">{y.year} in weeks</h2>
            <p className="text-[13px] text-ink-2">{pct(y.pct)} of the year is behind you</p>
          </div>
          <WeekStrip week={y.week} weeks={y.weeksInYear} />
          <div className="relative mt-2 h-4 text-[11px] text-ink-3" aria-hidden>
            {MONTHS.map((m, i) => {
              const doy = Math.round((new Date(y.year, i, 1).getTime() - new Date(y.year, 0, 1).getTime()) / 86400000)
              return (
                <span key={i} className="absolute" style={{ left: `${(Math.floor(doy / 7) / y.weeksInYear) * 100}%` }}>
                  {m}
                </span>
              )
            })}
          </div>
        </Panel>

        <Panel className="lg:col-span-7">
          <PanelHead
            title="The climb"
            sub={goals.length ? `${pct(overall)} of the way up across ${plural(goals.length, 'goal')}. Tap a flag to find it below.` : 'Add a goal to start climbing.'}
          />
          <Mountain
            goals={goals.map(({ g, p }) => ({ id: g.id, title: g.title, progress: p.progress, color: tone(areaOf(g.area).tone) }))}
            overall={overall}
            labels={wide}
            onPick={(id) => document.getElementById(`goal-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
          />
          {!wide && goals.length > 0 && (
            <ul className="mt-3 space-y-1.5">
              {[...goals]
                .sort((a, b) => b.p.progress - a.p.progress)
                .map(({ g, p }) => (
                  <li key={g.id} className="flex items-center gap-2.5 text-[13.5px]">
                    <Dot color={tone(areaOf(g.area).tone)} />
                    <span className="min-w-0 flex-1 truncate text-ink">{g.title}</span>
                    <span className="num text-ink-2">{pct(p.progress)}</span>
                  </li>
                ))}
            </ul>
          )}
        </Panel>

        <Panel className="lg:col-span-5">
          <PanelHead title="Life balance" sub="The last two weeks of habits, goals and check-ins, by area of life." />
          <Wheel items={balance.map((b) => ({ id: b.id, label: b.name, score: b.score, color: tone(b.tone) }))} label="Life balance by area" />
          {strong && weak && strong.id !== weak.id && (
            <p className="mt-2 text-center text-[13.5px] text-ink-2">
              {strong.name} is strongest right now. {weak.name} could use some time.
            </p>
          )}
          <ul className="mt-4 grid grid-cols-2 gap-x-5 gap-y-1.5">
            {balance.map((b) => (
              <li key={b.id} className="flex items-center gap-2 text-[13px]">
                <Dot color={tone(b.tone)} />
                <span className="flex-1 text-ink-2">{b.name}</span>
                <span className="num text-ink">{b.score != null ? pct(b.score) : 'No data'}</span>
              </li>
            ))}
          </ul>
        </Panel>

        {goals.length ? (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:col-span-12 lg:gap-5 xl:grid-cols-3">
            {goals.map(({ g, p }) => (
              <GoalCard key={g.id} g={g} p={p} />
            ))}
          </div>
        ) : (
          <Panel className="lg:col-span-12">
            <p className="text-[14px] text-ink-2">No goals yet. Give one a deadline and Tally will tell you if you’re ahead or behind.</p>
            <Button variant="accent" className="mt-3" onClick={() => openSheet('goal')}>
              <Plus size={16} /> Add your first goal
            </Button>
          </Panel>
        )}
      </div>
    </div>
  )
}

function GoalCard({ g, p }: { g: Goal; p: ReturnType<typeof goalPace> }) {
  const area = areaOf(g.area)
  const { toggleStep, setMetric, removeGoal } = useStore.getState()
  const showToast = useUI((u) => u.showToast)
  const celebrate = (after: Goal) => {
    if (goalProgress(after) >= 1 && goalProgress(g) < 1) showToast(`“${g.title}” is done. Well climbed.`)
  }
  return (
    <Panel id={`goal-${g.id}`} className="flex scroll-mt-24 flex-col">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[12.5px] text-ink-2">
          <Dot color={tone(area.tone)} />
          {area.name}
        </span>
        <StatusPill status={p.status} />
      </div>
      <h3 className="display mt-3 text-[31px] leading-[1.02] text-ink">{g.title}</h3>
      <div className="mt-4">
        <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[12.5px]">
          <span className="num font-semibold text-ink">{pct(p.progress)}</span>
          <span className="text-right text-ink-3">
            {p.daysLeft >= 0 ? `${plural(p.daysLeft, 'day')} left, due ${fmtDay(g.deadline, 'd MMM yyyy')}` : `Was due ${fmtDay(g.deadline, 'd MMM yyyy')}`}
          </span>
        </div>
        <ProgressBar value={p.progress} expected={p.status !== 'done' ? p.expected : undefined} color={tone(area.tone)} height={8} label={`${g.title} progress`} />
        {p.status !== 'done' && (
          <p className="mt-1.5 text-[12px] text-ink-3">Even pace by today: {pct(p.expected)}</p>
        )}
      </div>
      {g.metric ? (
        <div className="mt-4 flex items-center gap-3">
          <IconButton label="One less" className="well" onClick={() => setMetric(g.id, g.metric!.current - 1)}>
            <Minus size={16} />
          </IconButton>
          <p className="flex-1 text-center">
            <span className="display text-[36px] text-ink">
              <Odo value={num(g.metric.current)} />
            </span>
            <span className="text-[13px] text-ink-3">
              {' '}
              of {num(g.metric.target)} {g.metric.unit}
            </span>
          </p>
          <IconButton
            label="One more"
            className="well"
            onClick={() => {
              setMetric(g.id, g.metric!.current + 1)
              celebrate({ ...g, metric: { ...g.metric!, current: g.metric!.current + 1 } })
            }}
          >
            <Plus size={16} />
          </IconButton>
        </div>
      ) : (
        <ul className="mt-4 space-y-0.5">
          {g.steps.map((st) => (
            <li key={st.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={st.done}
                onClick={() => {
                  toggleStep(g.id, st.id)
                  celebrate({ ...g, steps: g.steps.map((x) => (x.id === st.id ? { ...x, done: !x.done } : x)) })
                }}
                className="flex w-full items-center gap-3 rounded-xl py-1.5 text-left"
              >
                <span
                  className={clsx(
                    'grid size-[20px] shrink-0 place-items-center rounded-md border-2 transition',
                    st.done ? 'border-accent bg-accent text-on-accent' : 'border-line-2',
                  )}
                >
                  {st.done && <Check size={12} strokeWidth={3} />}
                </span>
                <span className={clsx('text-[14px] leading-snug', st.done ? 'text-ink-3 line-through' : 'text-ink')}>{st.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-auto flex justify-end pt-4">
        <ConfirmButton size="sm" variant="ghost" onConfirm={() => removeGoal(g.id)} confirmText="Tap to delete">
          Delete goal
        </ConfirmButton>
      </div>
    </Panel>
  )
}
