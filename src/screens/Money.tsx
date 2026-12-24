import clsx from 'clsx'
import { addMonths, format } from 'date-fns'
import { ChevronLeft, ChevronRight, CircleDot, Clock3, Plus, TrendingDown, TrendingUp, X } from 'lucide-react'
import { useState } from 'react'
import { Bars, Donut, type Slice } from '../components/charts'
import { Jar } from '../components/illustrations'
import { Button, Chip, ConfirmButton, Dot, IconButton, Odo, Panel, PanelHead, ProgressBar, ScreenHeader, Stat } from '../components/ui'
import { jarStats, mean, monthSummary, sum, tone } from '../lib/calc'
import { addDaysISO, fmtDay, fromISO, iso } from '../lib/date'
import { money, pct, plural } from '../lib/format'
import { useNow } from '../lib/hooks'
import { Icon } from '../lib/icons'
import { useStore, useUI } from '../store/useStore'
import type { Jar as JarT, Txn } from '../store/types'

/** 1, 2 or 5 times a power of ten, nearest to x. */
function nice(x: number) {
  if (x <= 0) return 1
  const p = 10 ** Math.floor(Math.log10(x))
  const m = x / p
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p
}

export default function Money() {
  const s = useStore()
  const now = useNow(60_000)
  const today = iso(now)
  const [month, setMonth] = useState(today)
  const ms = monthSummary(s, month, today)
  const cur = s.profile.currency
  const monthName = format(fromISO(month), 'MMMM')
  const canNext = month.slice(0, 7) < today.slice(0, 7)
  const shift = (n: number) => {
    const next = iso(addMonths(fromISO(month), n))
    setMonth(next.slice(0, 7) === today.slice(0, 7) ? today : next)
  }
  return (
    <div>
      <ScreenHeader
        title="Money"
        sub={ms.isCurrent ? `${plural(ms.daysLeft, 'day')} left in ${monthName}` : format(fromISO(month), 'MMMM yyyy')}
        action={
          <div className="well flex items-center gap-1 rounded-full p-1">
            <IconButton label="Previous month" onClick={() => shift(-1)} className="size-8">
              <ChevronLeft size={17} />
            </IconButton>
            <span className="min-w-[118px] text-center text-[14px] font-medium text-ink">{format(fromISO(month), 'MMMM yyyy')}</span>
            <IconButton label="Next month" onClick={() => shift(1)} disabled={!canNext} className="size-8 disabled:opacity-30">
              <ChevronRight size={17} />
            </IconButton>
          </div>
        }
      />
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:gap-5">
        <Overview ms={ms} monthName={monthName} cur={cur} className="lg:col-span-7" />
        <WhereItWent ms={ms} monthName={monthName} cur={cur} className="lg:col-span-5" />
        <DayByDay ms={ms} today={today} cur={cur} className="lg:col-span-12" />
        <Jars today={today} cur={cur} className="lg:col-span-7" />
        <Payments ms={ms} today={today} cur={cur} className="lg:col-span-5" />
      </div>
    </div>
  )
}

type MS = ReturnType<typeof monthSummary>

function Overview({ ms, monthName, cur, className }: { ms: MS; monthName: string; cur: string; className?: string }) {
  const used = ms.budget ? ms.spent / ms.budget : 0
  const pace =
    ms.pace === 'over'
      ? { label: 'Over pace', Icon: Clock3, color: 'var(--warn)' }
      : ms.pace === 'under'
        ? { label: 'Under pace', Icon: TrendingDown, color: 'var(--good)' }
        : { label: 'On pace', Icon: CircleDot, color: 'var(--good)' }
  const diff = ms.spent - ms.prevSpent
  return (
    <Panel className={className}>
      <PanelHead
        title={ms.isCurrent ? 'This month' : monthName}
        sub={ms.isCurrent ? 'Spending against your monthly budget' : 'How the month ended'}
        action={
          ms.isCurrent && ms.spent > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-0.5 text-[12.5px] text-ink">
              <pace.Icon size={14} style={{ color: pace.color }} aria-hidden />
              {pace.label}
            </span>
          ) : null
        }
      />
      <p className="display text-[54px] leading-none text-ink sm:text-[66px]">
        <Odo value={money(ms.spent, cur)} />
      </p>
      <p className="mt-2 text-[13.5px] text-ink-2">spent of your {money(ms.budget, cur)} budget</p>
      <ProgressBar
        className="mt-5"
        height={12}
        value={used}
        expected={ms.isCurrent && ms.budget ? ms.expected / ms.budget : undefined}
        color={used > 1 ? 'var(--bad)' : 'var(--accent)'}
        label="Budget used"
      />
      <div className="mt-2 flex justify-between gap-3 text-[12px] text-ink-3">
        <span>{pct(used)} used</span>
        {ms.isCurrent && <span className="text-right">The line marks an even pace: {money(ms.expected, cur)} by today</span>}
      </div>
      <div className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-4">
        {ms.isCurrent ? (
          <Stat label="Yours a day" value={money(ms.perDay, cur)} sub={`for ${plural(ms.daysLeft, 'day')}`} valueClassName="text-[21px] sm:text-[30px]" />
        ) : (
          <Stat label={ms.left >= 0 ? 'Left over' : 'Over by'} value={money(Math.abs(ms.left), cur)} valueClassName="text-[21px] sm:text-[30px]" />
        )}
        <Stat label="Income" value={money(ms.income, cur)} sub={ms.income ? 'this month' : 'none logged'} valueClassName="text-[21px] sm:text-[30px]" />
        <Stat
          label="Kept"
          value={ms.savingsRate != null ? pct(Math.max(0, ms.savingsRate)) : '–'}
          sub={ms.income ? `${money(Math.abs(ms.net), cur)} ${ms.net >= 0 ? 'saved' : 'short'}` : 'Add income to see this'}
          valueClassName="text-[21px] sm:text-[30px]"
        />
      </div>
      {ms.isCurrent && ms.prevSpent > 0 && (
        <p className="mt-4 flex items-center gap-2 text-[13px] text-ink-2">
          {diff <= 0 ? <TrendingDown size={15} className="text-good-text" /> : <TrendingUp size={15} className="text-bad-text" />}
          {money(Math.abs(diff), cur)} {diff <= 0 ? 'less' : 'more'} than at this point last month
        </p>
      )}
    </Panel>
  )
}

function WhereItWent({ ms, monthName, cur, className }: { ms: MS; monthName: string; cur: string; className?: string }) {
  const [active, setActive] = useState<string | null>(null)
  const slices: Slice[] = ms.byCategory.map((c) => ({ id: c.id, label: c.name, value: c.amount, color: tone(c.tone) }))
  const sel = slices.find((x) => x.id === active)
  const total = ms.spent
  return (
    <Panel className={className}>
      <PanelHead title={`Where ${monthName} went`} sub={ms.biggest ? `${ms.biggest.name} takes the biggest share` : 'No spending logged yet'} />
      <div className="flex flex-col items-center gap-5 sm:flex-row lg:flex-col">
        <Donut data={slices} size={196} thickness={20} active={active} onActive={setActive} label={`Spending by category in ${monthName}`}>
          <div className="px-6">
            <p className="text-[12px] text-ink-3">{sel ? sel.label : 'Total'}</p>
            <p className="display text-[30px] leading-none text-ink">{money(sel ? sel.value : total, cur)}</p>
            <p className="mt-1 text-[12px] text-ink-3">{sel ? `${pct(sel.value / Math.max(1, total))} of spending` : plural(ms.txns.filter((t) => t.kind === 'expense').length, 'payment')}</p>
          </div>
        </Donut>
        <ul className="w-full min-w-0 flex-1 space-y-0.5">
          {[...slices]
            .sort((a, b) => b.value - a.value)
            .map((sl) => (
              <li
                key={sl.id}
                onMouseEnter={() => setActive(sl.id)}
                onMouseLeave={() => setActive(null)}
                onClick={() => setActive(active === sl.id ? null : sl.id)}
                className={clsx('flex cursor-default items-center gap-2.5 rounded-xl px-2 py-1.5 text-[13.5px] transition', active === sl.id && 'bg-wash')}
              >
                <Dot color={sl.color} />
                <span className="min-w-0 flex-1 truncate text-ink">{sl.label}</span>
                <span className="num text-ink">{money(sl.value, cur)}</span>
                <span className="num w-10 text-right text-ink-3">{pct(sl.value / Math.max(1, total))}</span>
              </li>
            ))}
        </ul>
      </div>
    </Panel>
  )
}

function DayByDay({ ms, today, cur, className }: { ms: MS; today: string; cur: string; className?: string }) {
  const categories = useStore((s) => s.categories)
  const fixedIds = categories.filter((c) => c.id === 'home' || c.id === 'bills').map((c) => c.id)
  const [everyday, setEveryday] = useState(true)
  const hide = everyday ? new Set(fixedIds) : new Set<string>()
  const expenses = ms.txns.filter((t) => t.kind === 'expense' && !hide.has(t.category))
  const data = ms.days.map((d) => ({
    key: d,
    label: fmtDay(d, 'EEE d MMM'),
    value: sum(expenses.filter((t) => t.date === d).map((t) => t.amount)),
  }))
  const upto = ms.isCurrent ? data.filter((d) => d.key <= today) : data
  const avg = mean(upto.map((d) => d.value))
  return (
    <Panel className={className}>
      <PanelHead
        title="Day by day"
        sub={`About ${money(avg, cur)} a day${everyday && fixedIds.length ? ', without home and bills' : ''}`}
        action={
          fixedIds.length ? (
            <Chip active={everyday} onClick={() => setEveryday(!everyday)}>
              Everyday only
            </Chip>
          ) : null
        }
      />
      <Bars
        data={data}
        height={120}
        highlight={ms.isCurrent ? today : '__none'}
        format={(v) => money(v, cur)}
        axis={(_, i) => ([0, 4, 9, 14, 19, 24, 29].includes(i) ? String(i + 1) : '')}
        label="Spending per day this month"
        className="pt-8"
      />
    </Panel>
  )
}

function jarLine(j: JarT, st: ReturnType<typeof jarStats>, cur: string) {
  if (st.done) return 'Full. Time to enjoy it.'
  if (j.deadline && st.needed != null) {
    const when = format(fromISO(j.deadline), 'MMMM yyyy')
    return st.onPace ? `On pace to fill by ${when}.` : `Put in ${money(st.needed, cur)} a month to fill it by ${when}.`
  }
  if (st.eta) return `At your pace, it fills in ${format(st.eta, 'MMMM yyyy')}.`
  return 'Add money to see when it fills.'
}

function Jars({ today, cur, className }: { today: string; cur: string; className?: string }) {
  const s = useStore()
  const openSheet = useUI((u) => u.openSheet)
  const showToast = useUI((u) => u.showToast)
  const total = sum(s.jars.map((j) => jarStats(j, today).saved))
  return (
    <Panel className={className}>
      <PanelHead
        title="Savings jars"
        sub={s.jars.length ? `${money(total, cur)} saved across ${plural(s.jars.length, 'jar')}` : 'Make a jar for something you’re saving towards.'}
        action={
          <Button size="sm" onClick={() => openSheet('jar')}>
            <Plus size={14} /> New jar
          </Button>
        }
      />
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-3">
        {s.jars.map((j) => {
          const st = jarStats(j, today)
          const quick = [nice(j.target / 20), nice(j.target / 8)].filter((v, i, a) => a.indexOf(v) === i)
          return (
            <div key={j.id} className="well flex min-w-0 flex-col rounded-2xl p-3 sm:p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[14.5px] font-medium leading-tight text-ink">{j.name}</p>
                <ConfirmButton size="sm" variant="ghost" className="-mr-2 -mt-1 h-7 px-2 text-[12px]" onConfirm={() => s.removeJar(j.id)} confirmText="Tap to delete">
                  <X size={14} />
                </ConfirmButton>
              </div>
              <div className="mx-auto w-[92px] py-2 sm:w-[120px]">
                <Jar pct={st.pct} color={tone(j.tone)} label={pct(st.pct)} id={j.id} />
              </div>
              <p className="display text-[24px] leading-none text-ink sm:text-[32px]">
                <Odo value={money(st.saved, cur)} />
              </p>
              <p className="mt-1 text-[12px] text-ink-3">of {money(j.target, cur)}</p>
              <p className="mt-2 text-[12.5px] leading-snug text-ink-2">{jarLine(j, st, cur)}</p>
              <div className="mt-auto flex flex-wrap gap-1.5 pt-3">
                {quick.map((a) => (
                  <Button
                    key={a}
                    size="sm"
                    className="h-7 px-2.5 text-[12px]"
                    onClick={() => {
                      s.deposit(j.id, a)
                      showToast(`${money(a, cur)} added to ${j.name}`)
                    }}
                  >
                    +{money(a, cur)}
                  </Button>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </Panel>
  )
}

function dayLabel(date: string, today: string) {
  if (date === today) return 'Today'
  if (date === addDaysISO(today, -1)) return 'Yesterday'
  return fmtDay(date, 'EEEE d MMMM')
}

function Payments({ ms, today, cur, className }: { ms: MS; today: string; cur: string; className?: string }) {
  const s = useStore()
  const openSheet = useUI((u) => u.openSheet)
  const list = ms.txns.slice(0, 60)
  const groups: [string, Txn[]][] = []
  list.forEach((t) => {
    const g = groups[groups.length - 1]
    if (g && g[0] === t.date) g[1].push(t)
    else groups.push([t.date, [t]])
  })
  const cat = (id: string) => s.categories.find((c) => c.id === id)
  return (
    <Panel className={clsx('flex flex-col', className)}>
      <PanelHead
        title="Payments"
        sub={`${plural(ms.txns.length, 'entry', 'entries')} this month`}
        action={
          <Button size="sm" variant="accent" onClick={() => openSheet('txn')}>
            <Plus size={14} /> Add
          </Button>
        }
      />
      {groups.length ? (
        <div className="-mx-1 max-h-[560px] overflow-y-auto px-1">
          {groups.map(([date, items]) => (
            <div key={date} className="mb-3">
              <p className="mb-1 text-[12px] text-ink-3">{dayLabel(date, today)}</p>
              <ul>
                {items.map((t) => {
                  const c = t.kind === 'expense' ? cat(t.category) : null
                  return (
                    <li key={t.id} className="group flex items-center gap-3 py-1.5">
                      <span
                        className="grid size-9 shrink-0 place-items-center rounded-full"
                        style={{
                          background: `color-mix(in oklab, ${c ? tone(c.tone) : 'var(--good)'} 20%, transparent)`,
                          color: c ? tone(c.tone) : 'var(--good-text)',
                        }}
                      >
                        <Icon name={c ? c.icon : 'piggy'} size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] text-ink">{t.note || c?.name || t.category}</span>
                        <span className="block text-[12px] text-ink-3">{t.kind === 'income' ? 'Income' : (c?.name ?? 'Other')}</span>
                      </span>
                      <span className={clsx('num shrink-0 text-[14px]', t.kind === 'income' ? 'text-good-text' : 'text-ink')}>
                        {t.kind === 'income' ? '+' : '−'}
                        {money(t.amount, cur)}
                      </span>
                      <IconButton label="Delete this entry" className="size-7 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100" onClick={() => s.removeTxn(t.id)}>
                        <X size={14} />
                      </IconButton>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[13px] text-ink-3">Nothing logged this month.</p>
      )}
    </Panel>
  )
}
