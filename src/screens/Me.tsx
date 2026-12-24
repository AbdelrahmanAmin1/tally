import clsx from 'clsx'
import { Copy, Download, Plus, Upload, X } from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Button, ConfirmButton, Dot, Field, IconButton, Odo, Panel, PanelHead, ScreenHeader, Segmented, Select, TextInput } from '../components/ui'
import { areaOf, lifeNumbers, suggestedCalories, tone } from '../lib/calc'
import { fmtDay, iso, todayISO } from '../lib/date'
import { CURRENCIES, compact, moneySymbol, num, num1 } from '../lib/format'
import { useNow } from '../lib/hooks'
import { Icon } from '../lib/icons'
import { pickData, useStore, useUI } from '../store/useStore'
import type { Data, Targets, ThemeId, WeekStart } from '../store/types'

export const THEMES: { id: ThemeId; name: string; accent: string; bg: string }[] = [
  { id: 'golden', name: 'Golden hour', accent: '#ffb65c', bg: '#131c3c' },
  { id: 'aurora', name: 'Aurora', accent: '#5fe3c1', bg: '#10233a' },
  { id: 'twilight', name: 'Twilight', accent: '#b9a2ff', bg: '#1a1736' },
  { id: 'bluehour', name: 'Blue hour', accent: '#74b6ff', bg: '#0f1f3f' },
  { id: 'rose', name: 'Rose dawn', accent: '#ff92b5', bg: '#2a1530' },
  { id: 'mars', name: 'Mars', accent: '#ff7a70', bg: '#2b1218' },
  { id: 'lagoon', name: 'Lagoon', accent: '#3fd3e3', bg: '#0c2430' },
  { id: 'meadow', name: 'Meadow', accent: '#8fd776', bg: '#10261f' },
  { id: 'saffron', name: 'Saffron', accent: '#ffd45e', bg: '#2a2012' },
  { id: 'moonstone', name: 'Moonstone', accent: '#c9d2e6', bg: '#1d2029' },
]

const PLACES: [string, number][] = [
  ['Cairo', 30.0],
  ['Alexandria', 31.2],
  ['Aswan', 24.1],
  ['Riyadh', 24.7],
  ['Jeddah', 21.5],
  ['Dubai', 25.2],
  ['Doha', 25.3],
  ['Kuwait City', 29.4],
  ['Amman', 31.9],
  ['Casablanca', 33.6],
  ['Istanbul', 41.0],
  ['London', 51.5],
  ['Berlin', 52.5],
  ['New York', 40.7],
  ['Toronto', 43.7],
  ['Sydney', -33.9],
]

export default function Me() {
  const name = useStore((s) => s.profile.name)
  const now = useNow(60_000)
  const today = iso(now)
  return (
    <div>
      <ScreenHeader title="Me" sub={name ? `Your details, targets and how Tally looks, ${name}.` : 'Your details, targets and how Tally looks.'} />
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:gap-5">
        <LifeNumbers today={today} className="lg:col-span-12" />
        <ProfilePanel className="lg:col-span-6" />
        <LookPanel className="lg:col-span-6" />
        <TargetsPanel today={today} className="lg:col-span-12" />
        <ListsPanel className="lg:col-span-12" />
        <DataPanel className="lg:col-span-12" />
      </div>
    </div>
  )
}

function LifeNumbers({ today, className }: { today: string; className?: string }) {
  const s = useStore()
  const l = lifeNumbers(s, today)
  if (!l)
    return (
      <Panel className={className}>
        <PanelHead title="Life in numbers" sub="Add your birthday below and Tally will count your days, weeks, heartbeats and full moons." />
      </Panel>
    )
  const stats: [string, string, string][] = [
    ['Age', `${l.age.years} years`, `${l.age.months} months and ${l.age.days} days`],
    ['Weeks lived', num(l.weeksAlive), `${num(l.monthsAlive)} months`],
    ['Next birthday', l.nextBirthday ? `${l.nextBirthday} days` : 'Today', `You turn ${l.turning}`],
    ['Heartbeats', `≈ ${compact(l.heartbeats)}`, 'At about 80 a minute'],
    ['Breaths', `≈ ${compact(l.breaths)}`, 'At about 16 a minute'],
    ['Spent asleep', `≈ ${num1(l.sleptYears)} years`, 'At your recent average'],
    ['Full moons', num(l.fullMoons), 'Seen so far'],
    ['Trips around the sun', String(l.age.years), 'And counting'],
  ]
  return (
    <Panel className={className}>
      <PanelHead title="Life in numbers" sub="Estimates for fun, from your birthday and everyday averages." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:items-end">
        <div>
          <p className="display text-[86px] leading-[0.85] text-ink sm:text-[112px]">
            <Odo value={num(l.daysAlive)} />
          </p>
          <p className="mt-3 text-[14px] text-ink-2">days alive. You were born on a {l.bornOn}.</p>
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
          {stats.map(([label, value, sub]) => (
            <div key={label} className="min-w-0 border-l-2 border-line pl-3">
              <dt className="text-[12.5px] text-ink-2">{label}</dt>
              <dd className="display mt-1 text-[28px] text-ink">{value}</dd>
              <dd className="mt-1 text-[12px] leading-snug text-ink-3">{sub}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Panel>
  )
}

function ProfilePanel({ className }: { className?: string }) {
  const p = useStore((s) => s.profile)
  const setProfile = useStore((s) => s.setProfile)
  const place = PLACES.find(([, lat]) => lat === p.latitude)
  return (
    <Panel className={className}>
      <PanelHead title="About you" sub="Used for greetings, life numbers, calories and the sky." />
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field label="Name">
          <TextInput value={p.name} onChange={(e) => setProfile({ name: e.target.value })} placeholder="Your first name" />
        </Field>
        <Field label="Birthday">
          <TextInput type="date" value={p.birthday ?? ''} max={todayISO()} onChange={(e) => setProfile({ birthday: e.target.value || undefined })} />
        </Field>
        <Field label="Currency">
          <Select value={p.currency} onChange={(e) => setProfile({ currency: e.target.value })}>
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c === moneySymbol(c) ? c : `${c} (${moneySymbol(c)})`}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Sky over" hint="Sets sunrise and sunset in the Today sky.">
          <Select value={place ? String(place[1]) : 'custom'} onChange={(e) => e.target.value !== 'custom' && setProfile({ latitude: Number(e.target.value) })}>
            {PLACES.map(([name, lat]) => (
              <option key={name} value={String(lat)}>
                {name}
              </option>
            ))}
            {!place && <option value="custom">Custom ({p.latitude}°)</option>}
          </Select>
        </Field>
        <Field label="Height (cm)">
          <TextInput inputMode="numeric" value={p.heightCm ?? ''} onChange={(e) => setProfile({ heightCm: Number(e.target.value) || undefined })} placeholder="175" />
        </Field>
        <Field label="Weight (kg)">
          <TextInput inputMode="decimal" value={p.weightKg ?? ''} onChange={(e) => setProfile({ weightKg: Number(e.target.value) || undefined })} placeholder="70" />
        </Field>
        <Field label="How active are you?">
          <Select value={String(p.activity)} onChange={(e) => setProfile({ activity: Number(e.target.value) })}>
            <option value="1.2">Mostly sitting</option>
            <option value="1.4">Lightly active</option>
            <option value="1.55">Active most days</option>
            <option value="1.725">Very active</option>
          </Select>
        </Field>
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink-2">Body, for the calorie estimate</p>
          <Segmented
            label="Body"
            className="w-full"
            value={p.sex ?? 'none'}
            onChange={(v) => setProfile({ sex: v === 'none' ? undefined : v })}
            options={[
              { value: 'female', label: 'Female' },
              { value: 'male', label: 'Male' },
              { value: 'none', label: 'Skip' },
            ]}
          />
        </div>
        <div className="sm:col-span-2">
          <p className="mb-1.5 text-[13px] font-medium text-ink-2">Weeks start on</p>
          <Segmented<WeekStart>
            label="First day of the week"
            value={p.weekStart}
            onChange={(v) => setProfile({ weekStart: v })}
            options={[
              { value: 6, label: 'Saturday' },
              { value: 0, label: 'Sunday' },
              { value: 1, label: 'Monday' },
            ]}
          />
        </div>
      </div>
    </Panel>
  )
}

function LookPanel({ className }: { className?: string }) {
  const st = useStore((s) => s.settings)
  const setSettings = useStore((s) => s.setSettings)
  return (
    <Panel className={className}>
      <PanelHead title="Look" sub="Ten colour themes, light or dark, and where the menu lives." />
      <div className="grid grid-cols-5 gap-x-1.5 gap-y-3">
        {THEMES.map((t) => {
          const on = st.theme === t.id
          return (
            <button
              key={t.id}
              type="button"
              aria-pressed={on}
              onClick={() => setSettings({ theme: t.id })}
              className="group flex flex-col items-center gap-1.5 text-center"
            >
              <span
                className={clsx('grid size-12 place-items-center rounded-2xl border-2 transition', on ? 'border-accent' : 'border-transparent group-hover:border-line-2')}
                style={{ background: t.bg }}
              >
                <span className="size-5 rounded-full" style={{ background: t.accent, boxShadow: `0 0 14px ${t.accent}` }} />
              </span>
              <span className={clsx('text-[12px] leading-tight', on ? 'font-medium text-ink' : 'text-ink-2')}>{t.name}</span>
            </button>
          )
        })}
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink-2">Appearance</p>
          <Segmented
            label="Appearance"
            className="w-full"
            value={st.mode}
            onChange={(mode) => setSettings({ mode })}
            options={[
              { value: 'dark', label: 'Dark' },
              { value: 'light', label: 'Light' },
              { value: 'auto', label: 'Device' },
            ]}
          />
        </div>
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink-2">Menu on big screens</p>
          <Segmented
            label="Menu"
            className="w-full"
            value={st.nav}
            onChange={(nav) => setSettings({ nav })}
            options={[
              { value: 'sidebar', label: 'Sidebar' },
              { value: 'dock', label: 'Floating dock' },
            ]}
          />
        </div>
      </div>
      <p className="mt-3 text-[12px] text-ink-3">On phones the menu is always a dock at the bottom.</p>
    </Panel>
  )
}

const TARGET_FIELDS: [keyof Targets, string, string][] = [
  ['water', 'Water a day', 'ml'],
  ['steps', 'Steps a day', 'steps'],
  ['sleep', 'Sleep a night', 'hours'],
  ['kcal', 'Calories a day', 'kcal'],
  ['protein', 'Protein a day', 'g'],
  ['carbs', 'Carbs a day', 'g'],
  ['fat', 'Fat a day', 'g'],
  ['focus', 'Focus a day', 'minutes'],
  ['pages', 'Pages a day', 'pages'],
  ['books', 'Books a year', 'books'],
  ['budget', 'Monthly budget', ''],
  ['workouts', 'Workouts a week', 'workouts'],
]

function TargetsPanel({ today, className }: { today: string; className?: string }) {
  const s = useStore()
  const age = lifeNumbers(s, today)?.age.years ?? null
  const suggestion = suggestedCalories(s.profile, age)
  return (
    <Panel className={className}>
      <PanelHead
        title="Targets"
        sub="Every bar, ring and ‘left to go’ in Tally is measured against these."
        action={
          suggestion ? (
            <Button size="sm" onClick={() => s.setTargets({ kcal: suggestion })} title="Mifflin–St Jeor estimate from your height, weight, age and activity">
              Use {num(suggestion)} kcal estimate
            </Button>
          ) : null
        }
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {TARGET_FIELDS.map(([k, label, unit]) => (
          <Field key={k} label={label} hint={k === 'budget' ? s.profile.currency : unit}>
            <TextInput
              inputMode="decimal"
              value={String(s.targets[k])}
              onChange={(e) => {
                const v = Number(e.target.value.replace(',', '.'))
                if (Number.isFinite(v) && v >= 0) s.setTargets({ [k]: v } as Partial<Targets>)
              }}
            />
          </Field>
        ))}
      </div>
    </Panel>
  )
}

function ListBlock({ title, onAdd, children, empty }: { title: string; onAdd: () => void; children: ReactNode[]; empty: string }) {
  return (
    <div className="well rounded-2xl p-3.5">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-[14px] font-semibold text-ink">{title}</h3>
        <IconButton label={`Add to ${title.toLowerCase()}`} className="size-8" onClick={onAdd}>
          <Plus size={16} />
        </IconButton>
      </div>
      {children.length ? <ul className="space-y-0.5">{children}</ul> : <p className="py-2 text-[13px] text-ink-3">{empty}</p>}
    </div>
  )
}

function Row({ icon, label, sub, onRemove }: { icon: ReactNode; label: string; sub?: string; onRemove: () => void }) {
  return (
    <li className="group flex items-center gap-2.5 py-1.5">
      <span className="shrink-0">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13.5px] text-ink">{label}</span>
        {sub && <span className="block text-[11.5px] text-ink-3">{sub}</span>}
      </span>
      <IconButton label={`Remove ${label}`} className="size-7 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100" onClick={onRemove}>
        <X size={14} />
      </IconButton>
    </li>
  )
}

function ListsPanel({ className }: { className?: string }) {
  const s = useStore()
  const openSheet = useUI((u) => u.openSheet)
  return (
    <Panel className={className}>
      <PanelHead title="Your lists" sub="What Tally asks you about each day." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ListBlock title="Habits" onAdd={() => openSheet('habit')} empty="No habits yet.">
          {s.habits.map((h) => (
            <Row
              key={h.id}
              icon={
                <span style={{ color: tone(areaOf(h.area).tone) }}>
                  <Icon name={h.icon} size={16} />
                </span>
              }
              label={h.name}
              sub={areaOf(h.area).name}
              onRemove={() => s.removeHabit(h.id)}
            />
          ))}
        </ListBlock>
        <ListBlock title="Supplements" onAdd={() => openSheet('supplement')} empty="None added.">
          {s.supplements.map((x) => (
            <Row key={x.id} icon={<Dot color={tone(x.tone)} />} label={x.name} sub={x.dose} onRemove={() => s.removeSupplement(x.id)} />
          ))}
        </ListBlock>
        <ListBlock title="Days without" onAdd={() => openSheet('streak')} empty="No streaks yet.">
          {s.streaks.map((x) => (
            <Row key={x.id} icon={<Icon name={x.icon} size={16} className="text-ink-3" />} label={x.name} sub={`Since ${fmtDay(x.since, 'd MMM yyyy')}`} onRemove={() => s.removeStreak(x.id)} />
          ))}
        </ListBlock>
        <ListBlock title="Money categories" onAdd={() => openSheet('category')} empty="No categories.">
          {s.categories.map((c) => (
            <Row
              key={c.id}
              icon={
                <span style={{ color: tone(c.tone) }}>
                  <Icon name={c.icon} size={16} />
                </span>
              }
              label={c.name}
              onRemove={() => s.removeCategory(c.id)}
            />
          ))}
        </ListBlock>
      </div>
    </Panel>
  )
}

type Saver = { save: (r: { filename: string; data: string }) => Promise<{ status: string }> }
type ClaudeHost = { claude?: { use?: (name: string) => Promise<unknown> } }

/** In the Claude preview, files are saved through the host's downloads capability. */
function useHostDownloads() {
  const [saver, setSaver] = useState<Saver | null>(null)
  useEffect(() => {
    if (!__SINGLE_FILE__) return
    let alive = true
    ;(window as unknown as ClaudeHost).claude
      ?.use?.('downloads')
      .then((ns) => alive && setSaver((ns as Saver | null) ?? null))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])
  return saver
}

function DataPanel({ className }: { className?: string }) {
  const s = useStore()
  const showToast = useUI((u) => u.showToast)
  const file = useRef<HTMLInputElement>(null)
  const saver = useHostDownloads()
  const canDownload = !__SINGLE_FILE__ || !!saver
  const exportData = async () => {
    const json = JSON.stringify(pickData(useStore.getState()), null, 2)
    if (saver) {
      try {
        const r = await saver.save({ filename: `tally-backup-${todayISO()}.json`, data: json })
        if (r.status === 'saved') showToast('Backup saved')
      } catch (e) {
        const code = (e as { code?: string }).code
        showToast(code === 'declined' ? 'Backup not saved' : 'Saving files isn’t available here. Use Copy backup instead.')
      }
      return
    }
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `tally-backup-${todayISO()}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 2000)
    showToast('Backup downloaded')
  }
  const importFile = async (f: File) => {
    try {
      const data = JSON.parse(await f.text()) as Data
      if (!data || typeof data !== 'object' || !data.profile || !data.days) throw new Error('not a backup')
      s.importData(data)
      showToast('Backup restored')
    } catch {
      showToast('That file isn’t a Tally backup. Choose a file you exported from Tally.')
    }
  }
  return (
    <Panel className={className}>
      <PanelHead title="Your data" sub="Everything stays in this browser on this device. No account, no servers. Download a backup now and then." />
      <div className="flex flex-wrap gap-2">
        {canDownload && (
          <Button onClick={exportData}>
            <Download size={15} /> Download backup
          </Button>
        )}
        <Button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(JSON.stringify(pickData(useStore.getState())))
              showToast('Backup copied. Paste it somewhere safe.')
            } catch {
              showToast('Copying isn’t allowed here. Use Download backup instead.')
            }
          }}
        >
          <Copy size={15} /> Copy backup
        </Button>
        <Button onClick={() => file.current?.click()}>
          <Upload size={15} /> Restore a backup
        </Button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) importFile(f)
            e.target.value = ''
          }}
        />
        <ConfirmButton
          onConfirm={() => {
            s.loadDemo()
            showToast('Sample data loaded')
          }}
          confirmText="Tap again: this replaces your data"
        >
          Load sample data
        </ConfirmButton>
        <ConfirmButton variant="danger" onConfirm={() => s.resetAll()} confirmText="Tap again to erase everything">
          Erase everything
        </ConfirmButton>
      </div>
    </Panel>
  )
}
