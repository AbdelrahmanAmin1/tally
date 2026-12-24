import clsx from 'clsx'
import { Check, Dumbbell, Plus, Undo2, X } from 'lucide-react'
import { Bars, Gauge, Ring } from '../components/charts'
import { Bottle, Hill, Medal } from '../components/illustrations'
import {
  Button,
  Chip,
  ConfirmButton,
  Dot,
  Field,
  IconButton,
  Odo,
  Panel,
  PanelHead,
  ProgressBar,
  ScreenHeader,
  TextInput,
} from '../components/ui'
import { dayOf, fuel, medal, readiness, series, sleepOn, streakDays, tone, waterPace, workoutsWeek } from '../lib/calc'
import { fmtDay, iso, lastNDays } from '../lib/date'
import { hours, litres, num, plural } from '../lib/format'
import { useNow } from '../lib/hooks'
import { Icon } from '../lib/icons'
import { useStore, useUI } from '../store/useStore'

const litresStr = (ml: number) => (ml / 1000).toFixed(2)
const WORKOUTS = ['Gym', 'Run', 'Walk', 'Swim', 'Yoga', 'Football']

export default function Health() {
  const now = useNow(60_000)
  const today = iso(now)
  return (
    <div>
      <ScreenHeader title="Health" sub={fmtDay(today)} />
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:gap-5">
        <ReadinessCard today={today} className="lg:col-span-5" />
        <FuelCard today={today} className="lg:col-span-7" />
        <WaterCard today={today} now={now} className="lg:col-span-4" />
        <SleepCard today={today} className="lg:col-span-4" />
        <MoveCard today={today} className="lg:col-span-4" />
        <SupplementsCard today={today} className="lg:col-span-5" />
        <StreaksCard today={today} className="lg:col-span-7" />
      </div>
    </div>
  )
}

type CardProps = { today: string; className?: string }

function ReadinessCard({ today, className }: CardProps) {
  const s = useStore()
  const r = readiness(s, today)
  const energy = dayOf(s, today).energy
  return (
    <Panel className={className}>
      <PanelHead title="Readiness" sub="From last night’s sleep, how you feel, and how steady your bedtime is." />
      <div className="flex flex-col items-center gap-5 sm:flex-row">
        <Ring value={(r.score ?? 0) / 100} size={150} stroke={12} label={`Readiness ${r.score ?? 'not available'}`}>
          <div>
            <p className="display text-[56px] leading-none text-ink">
              <Odo value={r.score != null ? String(r.score) : '–'} />
            </p>
            <p className="mt-0.5 text-[12px] text-ink-3">out of 100</p>
          </div>
        </Ring>
        <div className="w-full min-w-0 flex-1">
          <p className="display text-[28px] leading-[1.05] text-ink">{r.note}</p>
          <ul className="mt-4 space-y-2.5">
            {r.parts.map((p) => (
              <li key={p.label}>
                <div className="mb-1 flex justify-between text-[13px]">
                  <span className="text-ink-2">{p.label}</span>
                  <span className="num text-ink">{p.score ?? '–'}</span>
                </div>
                <ProgressBar value={(p.score ?? 0) / 100} height={5} label={p.label} />
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mt-5 border-t border-line pt-4">
        <label className="flex items-center justify-between text-[13px] text-ink-2" htmlFor="energy">
          <span>How do you feel right now?</span>
          <span className="num font-semibold text-ink">{energy != null ? `${energy}%` : 'Not set'}</span>
        </label>
        <input
          id="energy"
          type="range"
          min={0}
          max={100}
          step={5}
          value={energy ?? 60}
          onChange={(e) => s.setEnergy(today, Number(e.target.value))}
          className="mt-2 w-full"
        />
      </div>
    </Panel>
  )
}

function FuelCard({ today, className }: CardProps) {
  const s = useStore()
  const openSheet = useUI((u) => u.openSheet)
  const f = fuel(s, today)
  const t = s.targets
  const meals = [...dayOf(s, today).meals].sort((a, b) => a.time.localeCompare(b.time))
  const macros = [
    { label: 'Protein', v: f.protein, t: t.protein, c: 'var(--c1)' },
    { label: 'Carbs', v: f.carbs, t: t.carbs, c: 'var(--c2)' },
    { label: 'Fat', v: f.fat, t: t.fat, c: 'var(--c3)' },
  ]
  return (
    <Panel className={className}>
      <PanelHead
        title="Fuel"
        sub={f.remaining >= 0 ? `${num(f.remaining)} kcal left for today` : `${num(-f.remaining)} kcal over today’s target`}
        action={
          <Button size="sm" onClick={() => openSheet('meal')}>
            <Plus size={14} /> Add meal
          </Button>
        }
      />
      <div className="grid items-center gap-5 sm:grid-cols-[auto_1fr]">
        <Ring value={f.pct} size={150} stroke={12} label={`${f.kcal} of ${t.kcal} calories`} className="mx-auto">
          <div>
            <p className="display text-[42px] leading-none text-ink">
              <Odo value={num(f.kcal)} />
            </p>
            <p className="mt-0.5 text-[12px] text-ink-3">of {num(t.kcal)} kcal</p>
          </div>
        </Ring>
        <div className="space-y-3.5">
          {macros.map((m) => (
            <div key={m.label}>
              <div className="mb-1 flex justify-between text-[13px]">
                <span className="flex items-center gap-2 text-ink-2">
                  <Dot color={m.c} />
                  {m.label}
                </span>
                <span className="num text-ink">
                  {num(m.v)} <span className="text-ink-3">of {m.t} g</span>
                </span>
              </div>
              <ProgressBar value={m.v / m.t} color={m.c} height={6} label={m.label} />
            </div>
          ))}
        </div>
      </div>
      <ul className="mt-5 divide-y divide-line border-t border-line">
        {meals.length ? (
          meals.map((m) => (
            <li key={m.id} className="group flex items-center gap-3 py-2.5">
              <span className="num w-11 shrink-0 text-[12.5px] text-ink-3">{m.time}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] text-ink">{m.name}</span>
                <span className="text-[12px] text-ink-3">
                  Protein {m.protein} g, carbs {m.carbs} g, fat {m.fat} g
                </span>
              </span>
              <span className="num shrink-0 text-[14px] text-ink">{num(m.kcal)} kcal</span>
              <IconButton label={`Remove ${m.name}`} className="size-7 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100" onClick={() => s.removeMeal(today, m.id)}>
                <X size={14} />
              </IconButton>
            </li>
          ))
        ) : (
          <li className="py-4 text-[13px] text-ink-3">No meals logged today. Add one to start counting.</li>
        )}
      </ul>
    </Panel>
  )
}

function WaterCard({ today, now, className }: CardProps & { now: Date }) {
  const s = useStore()
  const day = dayOf(s, today)
  const t = s.targets
  const wp = waterPace(s, now)
  return (
    <Panel className={className}>
      <PanelHead title="Water" sub={wp.left > 0 ? `${litres(wp.left)} to go today` : 'Goal reached today'} />
      <div className="flex items-center gap-5">
        <Bottle pct={day.water / t.water} className="w-[84px]" />
        <div className="min-w-0 flex-1">
          <p className="display text-[50px] leading-none text-ink">
            <Odo value={litresStr(day.water)} />
            <span className="ml-1 text-[24px] text-ink-2">L</span>
          </p>
          <p className="mt-1.5 text-[12.5px] text-ink-3">
            of {(t.water / 1000).toFixed(1)} L, {plural(Math.floor(day.water / 250), 'glass', 'glasses')}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" onClick={() => s.addWater(250)}>
              <Plus size={14} /> Glass
            </Button>
            <Button size="sm" onClick={() => s.addWater(500)}>
              <Plus size={14} /> Bottle
            </Button>
            <IconButton label="Undo 250 ml" className="well size-8" onClick={() => s.addWater(-250)}>
              <Undo2 size={15} />
            </IconButton>
          </div>
        </div>
      </div>
      <Bars
        className="mt-6"
        height={54}
        goal={t.water}
        label="Water over the last 7 days"
        data={series(s, 'water', 7, today).map((d) => ({ key: d.date, label: fmtDay(d.date, 'EEE d'), value: d.value }))}
        format={(v) => litres(v)}
        axis={(d) => fmtDay(d.key, 'EEEEE')}
        color="var(--c1)"
      />
    </Panel>
  )
}

function SleepCard({ today, className }: CardProps) {
  const s = useStore()
  const r = readiness(s, today)
  const st = r.sleep
  const day = dayOf(s, today)
  const t = s.targets
  const sleepSeries = lastNDays(7, today).map((d) => ({ key: d, label: fmtDay(d, 'EEE d'), value: sleepOn(s, d) ?? 0 }))
  return (
    <Panel className={className}>
      <PanelHead title="Sleep" sub={st.avg != null ? `${hours(st.avg)} a night this week` : 'Log your sleep to see patterns.'} />
      <Gauge value={(st.last ?? 0) / t.sleep} size={220} label={`Slept ${st.last != null ? hours(st.last) : 'not logged'} last night`}>
        <p className="display text-[40px] leading-none text-ink">{st.last != null ? hours(st.last) : '–'}</p>
        <p className="mt-1 text-[12px] text-ink-3">last night, goal {hours(t.sleep)}</p>
      </Gauge>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <Field label="Went to bed">
          <TextInput type="time" value={day.sleep?.bed ?? ''} onChange={(e) => e.target.value && s.setSleep(today, e.target.value, day.sleep?.wake ?? '07:00')} />
        </Field>
        <Field label="Woke up">
          <TextInput type="time" value={day.sleep?.wake ?? ''} onChange={(e) => e.target.value && s.setSleep(today, day.sleep?.bed ?? '23:00', e.target.value)} />
        </Field>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 text-[12.5px]">
        <p className="text-ink-2">
          Short this week <span className="block text-[15px] font-semibold text-ink">{hours(st.debt)}</span>
        </p>
        <p className="text-ink-2">
          Usual bedtime <span className="num block text-[15px] font-semibold text-ink">{st.bedAvg ?? '–'}</span>
        </p>
      </div>
      <Bars
        className="mt-4"
        height={54}
        goal={t.sleep}
        label="Sleep over the last 7 nights"
        data={sleepSeries}
        format={(v) => hours(v)}
        axis={(d) => fmtDay(d.key, 'EEEEE')}
        color="var(--c7)"
      />
    </Panel>
  )
}

function MoveCard({ today, className }: CardProps) {
  const s = useStore()
  const day = dayOf(s, today)
  const t = s.targets
  const wk = workoutsWeek(s, today)
  return (
    <Panel className={className}>
      <PanelHead title="Steps" sub={day.steps >= t.steps ? 'Goal reached today' : `${num(t.steps - day.steps)} more to your goal`} />
      <Hill pct={day.steps / t.steps} />
      <div className="mt-1 flex items-end justify-between gap-3">
        <p className="display text-[46px] leading-none text-ink">
          <Odo value={num(day.steps)} />
        </p>
        <p className="pb-1 text-[12.5px] text-ink-3">of {num(t.steps)}</p>
      </div>
      <div className="mt-3 flex gap-2">
        <Button size="sm" onClick={() => s.addSteps(500)}>
          <Plus size={14} /> 500
        </Button>
        <Button size="sm" onClick={() => s.addSteps(1000)}>
          <Plus size={14} /> 1,000
        </Button>
      </div>
      <div className="mt-5 border-t border-line pt-4">
        <div className="flex justify-between text-[13px]">
          <span className="text-ink-2">Workouts this week</span>
          <span className="num text-ink">
            {wk.count} of {t.workouts}
          </span>
        </div>
        <div className="mt-2.5 flex gap-1">
          {wk.days.map((d) => (
            <div key={d.date} className="min-w-0 flex-1 text-center">
              <div
                title={d.workout ?? undefined}
                className={clsx(
                  'mx-auto grid size-8 place-items-center rounded-full border',
                  d.workout ? 'border-transparent bg-accent text-on-accent' : d.future ? 'border-dashed border-line' : 'border-line',
                )}
              >
                {d.workout && <Dumbbell size={14} />}
              </div>
              <span className={clsx('mt-1 block text-[11px]', d.date === today ? 'font-semibold text-ink' : 'text-ink-3')}>{fmtDay(d.date, 'EEEEE')}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[12.5px] text-ink-2">Today’s workout</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {WORKOUTS.map((w) => (
            <Chip key={w} active={day.workout === w} onClick={() => s.setWorkout(today, day.workout === w ? undefined : w)}>
              {w}
            </Chip>
          ))}
        </div>
      </div>
    </Panel>
  )
}

function Capsule({ color, on }: { color: string; on: boolean }) {
  return (
    <svg width="58" height="30" viewBox="0 0 58 30" aria-hidden className="-rotate-12">
      <rect x="1" y="5" width="56" height="20" rx="10" fill="var(--panel-solid)" stroke="var(--line-2)" />
      <path d="M11 5 H29 V25 H11 A10 10 0 0 1 11 5 Z" fill={color} opacity={on ? 1 : 0.55} />
      {on && <path d="M34 15 l4 4 8 -8" stroke={color} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
      <rect x="8" y="8" width="16" height="3" rx="1.5" fill="#fff" opacity={0.35} />
    </svg>
  )
}

function SupplementsCard({ today, className }: CardProps) {
  const s = useStore()
  const openSheet = useUI((u) => u.openSheet)
  const day = dayOf(s, today)
  const taken = s.supplements.filter((x) => day.supps.includes(x.id)).length
  return (
    <Panel className={className}>
      <PanelHead
        title="Supplements"
        sub={s.supplements.length ? `${taken} of ${s.supplements.length} taken today` : 'Add the ones you take to tick them off each day.'}
        action={
          <IconButton label="Add a supplement" className="well" onClick={() => openSheet('supplement')}>
            <Plus size={16} />
          </IconButton>
        }
      />
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
        {s.supplements.map((x) => {
          const on = day.supps.includes(x.id)
          return (
            <button
              key={x.id}
              type="button"
              aria-pressed={on}
              onClick={() => s.toggleSupp(today, x.id)}
              className={clsx(
                'flex flex-col items-center gap-2 rounded-2xl border px-2 py-3.5 text-center transition active:scale-[0.97]',
                on ? 'border-[color-mix(in_oklab,var(--accent)_45%,transparent)] bg-[color-mix(in_oklab,var(--accent)_12%,transparent)]' : 'well hover:border-line-2',
              )}
            >
              <Capsule color={tone(x.tone)} on={on} />
              <span className="text-[13.5px] leading-tight text-ink">{x.name}</span>
              <span className={clsx('flex items-center gap-1 text-[11.5px]', on ? 'text-ink-2' : 'text-ink-3')}>
                {on && <Check size={12} />}
                {on ? 'Taken' : x.dose}
              </span>
            </button>
          )
        })}
      </div>
    </Panel>
  )
}

function StreaksCard({ today, className }: CardProps) {
  const s = useStore()
  const openSheet = useUI((u) => u.openSheet)
  return (
    <Panel className={className}>
      <PanelHead
        title="Days without"
        sub="Take a break from something. Tally counts the days and hands out medals."
        action={
          <IconButton label="Start a new streak" className="well" onClick={() => openSheet('streak')}>
            <Plus size={16} />
          </IconButton>
        }
      />
      {s.streaks.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {s.streaks.map((x) => {
            const d = streakDays(x, today)
            const m = medal(d)
            return (
              <div key={x.id} className="well flex flex-col rounded-2xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <span className="flex items-center gap-2 text-[13.5px] leading-tight text-ink">
                    <Icon name={x.icon} size={16} className="shrink-0 text-ink-3" />
                    {x.name}
                  </span>
                  <Medal tier={m.tier} id={x.id} size={34} />
                </div>
                <p className="display mt-1 text-[46px] leading-none text-ink">
                  <Odo value={num(d)} />
                  <span className="ml-1.5 text-[18px] text-ink-2">{d === 1 ? 'day' : 'days'}</span>
                </p>
                <p className="mt-1.5 text-[12px] text-ink-3">{m.next ? `${plural(m.toNext, 'day')} to the ${m.nextName} medal` : 'Every medal earned'}</p>
                <ProgressBar value={m.progress} height={5} className="mt-2" label="Progress to the next medal" />
                <div className="mt-auto flex items-center justify-between pt-3 text-[12px] text-ink-3">
                  <span>Best {plural(Math.max(x.best, d), 'day')}</span>
                  <ConfirmButton size="sm" variant="ghost" onConfirm={() => s.resetStreak(x.id)} confirmText="Tap to reset">
                    Reset
                  </ConfirmButton>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <Button onClick={() => openSheet('streak')}>
          <Plus size={15} /> Start your first streak
        </Button>
      )}
    </Panel>
  )
}
