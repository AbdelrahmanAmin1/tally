import clsx from 'clsx'
import { Check, Pause, Play, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Bars, Ring } from '../components/charts'
import { BookCover, Garden, Shelf, YearPixels } from '../components/illustrations'
import { Button, Chip, ConfirmButton, Odo, Panel, PanelHead, ProgressBar, ScreenHeader, Stat } from '../components/ui'
import { MOODS, dayOf, focusWeek, moodLabel, moodStats, readingStats } from '../lib/calc'
import { fmtDay, iso, lastNDays } from '../lib/date'
import { duration, num1, pct, plural } from '../lib/format'
import { useNow } from '../lib/hooks'
import { getTimerLeft, useStore, useUI } from '../store/useStore'
import type { Mood } from '../store/types'
import { MOOD_ICONS } from './Today'

export default function Mind() {
  const now = useNow(60_000)
  const today = iso(now)
  return (
    <div>
      <ScreenHeader title="Mind" sub="Mood, focus and reading" />
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:gap-5">
        <CheckIn today={today} className="lg:col-span-5" />
        <Focus today={today} className="lg:col-span-7" />
        <Pixels today={today} className="lg:col-span-12" />
        <Reading today={today} className="lg:col-span-7" />
        <ShelfCard today={today} className="lg:col-span-5" />
      </div>
    </div>
  )
}

type P = { today: string; className?: string }

function CheckIn({ today, className }: P) {
  const s = useStore()
  const day = dayOf(s, today)
  const ms = moodStats(s, today)
  const [note, setNote] = useState(day.note ?? '')
  useEffect(() => setNote(day.note ?? ''), [day.note, today])
  return (
    <Panel className={className}>
      <PanelHead title="Check in" sub={fmtDay(today)} />
      <p className="display text-[34px] leading-[1.05] text-ink">{day.mood ? `Feeling ${moodLabel(day.mood).toLowerCase()} today.` : 'How are you today?'}</p>
      <div className="mt-4 grid grid-cols-5 gap-1.5 sm:gap-2">
        {MOODS.map((m, i) => {
          const F = MOOD_ICONS[i]
          const on = day.mood === m.v
          return (
            <button
              key={m.v}
              type="button"
              aria-pressed={on}
              onClick={() => s.setMood(today, on ? undefined : (m.v as Mood))}
              className={clsx('flex flex-col items-center gap-1.5 rounded-2xl border px-1 py-2.5 transition active:scale-95', on ? 'border-transparent' : 'border-line text-ink-2 hover:text-ink')}
              style={on ? { background: `var(--mood-${m.v})`, color: `var(--mood-ink-${m.v})` } : undefined}
            >
              <F size={22} />
              <span className="text-[12px]">{m.label}</span>
            </button>
          )
        })}
      </div>
      <div className="mt-5">
        <label className="flex items-center justify-between text-[13px] text-ink-2" htmlFor="energy-mind">
          <span>Energy</span>
          <span className="num font-semibold text-ink">{day.energy != null ? `${day.energy}%` : 'Not set'}</span>
        </label>
        <input id="energy-mind" type="range" min={0} max={100} step={5} value={day.energy ?? 60} onChange={(e) => s.setEnergy(today, Number(e.target.value))} className="mt-2 w-full" />
      </div>
      <label className="mt-4 block">
        <span className="mb-1.5 block text-[13px] font-medium text-ink-2">One line about today</span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => note !== (day.note ?? '') && s.setMood(today, day.mood, note)}
          placeholder="What made today today?"
          rows={2}
          className="well w-full resize-none rounded-xl p-3 text-[15px] text-ink outline-none placeholder:text-ink-3 focus:border-[color-mix(in_oklab,var(--accent)_60%,transparent)]"
        />
      </label>
      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4">
        <Stat label="Average mood, 30 days" value={ms.avg30 != null ? num1(ms.avg30) : '–'} sub={ms.avg30 != null ? `${moodLabel(ms.avg30)}, from ${plural(ms.logged30, 'check-in')}` : 'Log a few days'} />
        <Stat label="Your best days" value={ms.bestWeekday ?? '–'} sub="By average mood" valueClassName="text-[26px]" />
      </div>
    </Panel>
  )
}

function Focus({ today, className }: P) {
  const s = useStore()
  const [len, setLen] = useState(25)
  const timer = s.timer
  const tick = useNow(1000, !!timer)
  void tick
  const left = timer ? Math.max(0, getTimerLeft(timer)) : len * 60000
  const fw = focusWeek(s, today)
  const mm = String(Math.floor(left / 60000)).padStart(2, '0')
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, '0')
  return (
    <Panel className={className}>
      <PanelHead title="Focus garden" sub={`${duration(fw.total)} this week across ${plural(fw.sessions, 'session')}. Each finished session plants a flower.`} />
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-end">
        <div className="text-center sm:text-left">
          <p className="display num text-[76px] leading-none text-ink">
            <Odo value={`${mm}:${ss}`} />
          </p>
          <p className="mt-1 text-[12.5px] text-ink-3">{timer ? (timer.pausedLeft != null ? 'Paused' : 'Focusing. Your flower is growing.') : 'Ready when you are'}</p>
        </div>
        <div className="flex flex-1 flex-col items-center gap-2.5 sm:items-end">
          {!timer && (
            <div className="flex gap-1.5">
              {[15, 25, 50].map((m) => (
                <Chip key={m} active={len === m} onClick={() => setLen(m)}>
                  {m} min
                </Chip>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            {!timer ? (
              <Button variant="accent" onClick={() => s.startTimer(len)}>
                <Play size={15} /> Start focusing
              </Button>
            ) : (
              <>
                <Button onClick={() => (timer.pausedLeft != null ? s.resumeTimer() : s.pauseTimer())}>
                  {timer.pausedLeft != null ? <Play size={15} /> : <Pause size={15} />}
                  {timer.pausedLeft != null ? 'Resume' : 'Pause'}
                </Button>
                <ConfirmButton variant="ghost" onConfirm={() => s.stopTimer(true)} confirmText="Tap to stop">
                  Stop
                </ConfirmButton>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="mt-5">
        <Garden days={fw.days} today={today} />
      </div>
    </Panel>
  )
}

function Pixels({ today, className }: P) {
  const s = useStore()
  const openSheet = useUI((u) => u.openSheet)
  const ms = moodStats(s, today)
  const year = Number(today.slice(0, 4))
  return (
    <Panel className={className}>
      <PanelHead title={`${year} in pixels`} sub="One square a day, coloured by mood. Tap a day to fill it in or add a note." />
      <YearPixels year={year} days={s.days} today={today} onPick={(d) => openSheet('day', d)} />
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12.5px] text-ink-2">
        {MOODS.map((m) => (
          <span key={m.v} className="flex items-center gap-1.5">
            <span className="size-3 rounded-[3px]" style={{ background: `var(--mood-${m.v})` }} />
            {m.label}
            <span className="num text-ink-3">{ms.counts[m.v - 1]}</span>
          </span>
        ))}
      </div>
    </Panel>
  )
}

function Reading({ today, className }: P) {
  const s = useStore()
  const openSheet = useUI((u) => u.openSheet)
  const showToast = useUI((u) => u.showToast)
  const r = readingStats(s, today)
  const cur = r.current
  const year = today.slice(0, 4)
  const goalLine =
    r.toGo === 0
      ? `Goal reached for ${year}.`
      : r.behind > 0
        ? `${plural(r.behind, 'book')} behind. ${r.catchUp} pages a day catches you up.`
        : `On track. ${r.catchUp} pages a day gets you there.`
  return (
    <Panel className={className}>
      <PanelHead
        title="Reading"
        sub={`${r.done} of ${plural(r.goal, 'book')} read in ${year}`}
        action={
          <Button size="sm" onClick={() => openSheet('book')}>
            <Plus size={14} /> Add book
          </Button>
        }
      />
      <div className="grid items-center gap-5 sm:grid-cols-[1fr_auto]">
        {cur ? (
          <div className="flex gap-4">
            <BookCover book={cur} className="h-[164px] w-[110px]" />
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] text-ink-3">Reading now</p>
              <h3 className="display mt-0.5 text-[30px] leading-[1.02] text-ink">{cur.title}</h3>
              <p className="mt-1 text-[13px] text-ink-2">{cur.author}</p>
              <div className="mt-3 flex items-baseline justify-between text-[12.5px] text-ink-2">
                <span>
                  Page{' '}
                  <span className="num font-semibold text-ink">
                    <Odo value={String(cur.page)} />
                  </span>{' '}
                  of {cur.pages}
                </span>
                <span className="num">{pct(cur.page / cur.pages)}</span>
              </div>
              <ProgressBar value={cur.page / cur.pages} className="mt-1.5" label="Book progress" />
              <p className="mt-2 text-[12.5px] leading-snug text-ink-3">
                {r.daysToFinish ? `At ${Math.round(r.pace)} pages a day you’ll finish in ${plural(r.daysToFinish, 'day')}.` : 'Log pages to see when you’ll finish.'}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Button size="sm" onClick={() => s.addPages(10)}>
                  <Plus size={14} /> 10 pages
                </Button>
                <Button size="sm" onClick={() => s.addPages(1)}>
                  <Plus size={14} /> 1
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    s.finishBook(cur.id)
                    showToast(`Finished “${cur.title}”. That’s ${r.done + 1} this year.`)
                  }}
                >
                  <Check size={14} /> I finished it
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-[14px] text-ink-2">Nothing on the go. Tap a faded book on your shelf, or add one.</p>
        )}
        <div className="flex flex-col items-center border-t border-line pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
          <Ring value={r.goal ? r.done / r.goal : 0} size={116} stroke={10} label={`${r.done} of ${r.goal} books`}>
            <div>
              <p className="display text-[38px] leading-none text-ink">{r.done}</p>
              <p className="text-[11.5px] text-ink-3">of {r.goal} books</p>
            </div>
          </Ring>
          <p className="mt-3 max-w-[190px] text-center text-[12.5px] leading-snug text-ink-2">{goalLine}</p>
        </div>
      </div>
      <Bars
        className="mt-6"
        height={50}
        goal={s.targets.pages}
        label="Pages read over the last 14 days"
        data={lastNDays(14, today).map((d) => ({ key: d, label: fmtDay(d, 'EEE d'), value: s.days[d]?.pages ?? 0 }))}
        format={(v) => `${Math.round(v)} pages`}
        axis={(d, i) => (i % 2 === 0 ? fmtDay(d.key, 'EEEEE') : '')}
        color="var(--c3)"
      />
    </Panel>
  )
}

function ShelfCard({ today, className }: P) {
  const s = useStore()
  const showToast = useUI((u) => u.showToast)
  const year = today.slice(0, 4)
  const r = readingStats(s, today)
  const books = [
    ...s.books.filter((b) => b.status === 'done' && b.finished?.startsWith(year)),
    ...s.books.filter((b) => b.status === 'reading'),
    ...s.books.filter((b) => b.status === 'next'),
  ]
  const next = s.books.filter((b) => b.status === 'next').length
  return (
    <Panel className={className}>
      <PanelHead title="Your shelf" sub={`${plural(r.done, 'book')} read this year, ${next} up next`} />
      {books.length ? (
        <Shelf
          books={books}
          onPick={(b) => {
            if (b.status === 'next') {
              s.startBook(b.id)
              showToast(`Now reading “${b.title}”`)
            }
          }}
        />
      ) : (
        <p className="text-[13px] text-ink-3">Books you add show up here.</p>
      )}
      <p className="mt-3 text-[12px] text-ink-3">Faded books are up next. Tap one to start reading it.</p>
    </Panel>
  )
}
