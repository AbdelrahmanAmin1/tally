import clsx from 'clsx'
import { format } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { type FormEvent, type ReactNode, useEffect, useState } from 'react'
import { Button, Chip, Dot, Field, IconButton, Segmented, Sheet, TextInput } from '../components/ui'
import { AREAS, MOODS, tone } from '../lib/calc'
import { addDaysISO, fmtDay, todayISO } from '../lib/date'
import { money, moneySymbol } from '../lib/format'
import { CATEGORY_ICON_CHOICES, HABIT_ICON_CHOICES, Icon, STREAK_ICON_CHOICES } from '../lib/icons'
import { useStore, useUI } from '../store/useStore'
import type { AreaId, Book, Mood } from '../store/types'
import { MOOD_ICONS } from './Today'

export function Sheets() {
  const sheet = useUI((u) => u.sheet)
  const close = useUI((u) => u.closeSheet)
  const k = sheet?.kind
  return (
    <>
      <Sheet open={k === 'meal'} onClose={close} title="Add a meal">
        <MealForm onDone={close} />
      </Sheet>
      <Sheet open={k === 'txn'} onClose={close} title="Add money in or out">
        <TxnForm onDone={close} />
      </Sheet>
      <Sheet open={k === 'goal'} onClose={close} title="New goal">
        <GoalForm onDone={close} />
      </Sheet>
      <Sheet open={k === 'jar'} onClose={close} title="New savings jar">
        <JarForm onDone={close} />
      </Sheet>
      <Sheet open={k === 'book'} onClose={close} title="Add a book">
        <BookForm onDone={close} />
      </Sheet>
      <Sheet open={k === 'habit'} onClose={close} title="New habit">
        <HabitForm onDone={close} />
      </Sheet>
      <Sheet open={k === 'streak'} onClose={close} title="Days without">
        <StreakForm onDone={close} />
      </Sheet>
      <Sheet open={k === 'supplement'} onClose={close} title="New supplement">
        <SupplementForm onDone={close} />
      </Sheet>
      <Sheet open={k === 'category'} onClose={close} title="New category">
        <CategoryForm onDone={close} />
      </Sheet>
      <Sheet open={k === 'day'} onClose={close} title="Your day">
        <DayForm start={sheet?.arg ?? todayISO()} onDone={close} />
      </Sheet>
    </>
  )
}

type FormProps = { onDone: () => void }

function Form({ onSubmit, children, submit, disabled }: { onSubmit: () => void; children: ReactNode; submit: string; disabled?: boolean }) {
  return (
    <form
      className="space-y-4"
      onSubmit={(e: FormEvent) => {
        e.preventDefault()
        if (!disabled) onSubmit()
      }}
    >
      {children}
      <Button type="submit" variant="accent" size="lg" className="w-full" disabled={disabled}>
        {submit}
      </Button>
    </form>
  )
}

const n = (v: string) => {
  const x = Number(v.replace(',', '.'))
  return Number.isFinite(x) ? x : 0
}

function ToneChoice({ value, onChange }: { value: number; onChange: (t: number) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Colour">
      {[1, 2, 3, 4, 5, 6, 7, 8].map((t) => (
        <button
          key={t}
          type="button"
          role="radio"
          aria-checked={value === t}
          aria-label={`Colour ${t}`}
          onClick={() => onChange(t)}
          className={clsx('size-8 rounded-full transition', value === t ? 'ring-2 ring-ink ring-offset-2 ring-offset-[color:var(--panel-solid)]' : 'hover:scale-110')}
          style={{ background: tone(t) }}
        />
      ))}
    </div>
  )
}

function IconChoice({ choices, value, onChange }: { choices: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Icon">
      {choices.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          aria-label={c}
          onClick={() => onChange(c)}
          className={clsx(
            'grid size-10 place-items-center rounded-xl border transition',
            value === c ? 'border-accent bg-[color-mix(in_oklab,var(--accent)_16%,transparent)] text-ink' : 'border-line text-ink-2 hover:text-ink',
          )}
        >
          <Icon name={c} size={18} />
        </button>
      ))}
    </div>
  )
}

function AreaChoice({ value, onChange }: { value: AreaId; onChange: (a: AreaId) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {AREAS.map((a) => (
        <Chip key={a.id} active={value === a.id} onClick={() => onChange(a.id)}>
          <Dot color={tone(a.tone)} className="size-2" />
          {a.name}
        </Chip>
      ))}
    </div>
  )
}

/* ───────── meals ───────── */
const MEAL_PRESETS: [string, number, number, number, number][] = [
  ['Foul with eggs and bread', 520, 28, 58, 18],
  ['Koshari', 750, 22, 128, 16],
  ['Ta’ameya sandwich', 380, 12, 48, 15],
  ['Grilled chicken with rice', 680, 48, 74, 16],
  ['Oats with milk', 350, 14, 55, 8],
  ['Greek yogurt with honey', 210, 15, 26, 5],
  ['Tuna salad', 430, 34, 18, 22],
  ['Coffee with milk', 90, 4, 8, 4],
  ['A piece of fruit', 95, 1, 24, 0],
]
function MealForm({ onDone }: FormProps) {
  const addMeal = useStore((s) => s.addMeal)
  const showToast = useUI((u) => u.showToast)
  const [f, setF] = useState({ name: '', kcal: '', protein: '', carbs: '', fat: '', time: format(new Date(), 'HH:mm') })
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  return (
    <Form
      submit="Add meal"
      disabled={!f.name.trim() || !n(f.kcal)}
      onSubmit={() => {
        addMeal(todayISO(), { name: f.name.trim(), kcal: n(f.kcal), protein: n(f.protein), carbs: n(f.carbs), fat: n(f.fat), time: f.time || '12:00' })
        showToast(`Added ${n(f.kcal)} kcal`)
        onDone()
      }}
    >
      <div>
        <p className="mb-1.5 text-[13px] font-medium text-ink-2">Quick picks</p>
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {MEAL_PRESETS.map(([name, kcal, p, c, fat]) => (
            <Chip key={name} active={f.name === name} onClick={() => setF({ ...f, name, kcal: String(kcal), protein: String(p), carbs: String(c), fat: String(fat) })}>
              {name}
            </Chip>
          ))}
        </div>
        <p className="mt-1 text-[12px] text-ink-3">Quick picks are rough estimates. Change any number.</p>
      </div>
      <Field label="What did you eat?">
        <TextInput value={f.name} onChange={set('name')} placeholder="Lentil soup" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Calories (kcal)">
          <TextInput inputMode="numeric" value={f.kcal} onChange={set('kcal')} placeholder="450" />
        </Field>
        <Field label="Time">
          <TextInput type="time" value={f.time} onChange={set('time')} />
        </Field>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Protein (g)">
          <TextInput inputMode="numeric" value={f.protein} onChange={set('protein')} placeholder="0" />
        </Field>
        <Field label="Carbs (g)">
          <TextInput inputMode="numeric" value={f.carbs} onChange={set('carbs')} placeholder="0" />
        </Field>
        <Field label="Fat (g)">
          <TextInput inputMode="numeric" value={f.fat} onChange={set('fat')} placeholder="0" />
        </Field>
      </div>
    </Form>
  )
}

/* ───────── money in / out ───────── */
const INCOME = ['Salary', 'Freelance', 'Gift', 'Other']
function TxnForm({ onDone }: FormProps) {
  const s = useStore()
  const showToast = useUI((u) => u.showToast)
  const [kind, setKind] = useState<'expense' | 'income'>('expense')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState(s.categories[1]?.id ?? s.categories[0]?.id ?? 'other')
  const [source, setSource] = useState('Salary')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(todayISO())
  const cur = s.profile.currency
  const catName = s.categories.find((c) => c.id === category)?.name ?? 'Other'
  return (
    <Form
      submit={kind === 'expense' ? 'Add spending' : 'Add income'}
      disabled={!(n(amount) > 0)}
      onSubmit={() => {
        s.addTxn({ kind, amount: n(amount), category: kind === 'expense' ? category : source, note: note.trim() || undefined, date })
        showToast(kind === 'expense' ? `${money(n(amount), cur)} added to ${catName}` : `${money(n(amount), cur)} income added`)
        onDone()
      }}
    >
      <Segmented
        label="Money in or out"
        className="w-full"
        value={kind}
        onChange={setKind}
        options={[
          { value: 'expense', label: 'Spent' },
          { value: 'income', label: 'Earned' },
        ]}
      />
      <label className="well flex items-baseline gap-2 rounded-2xl px-4 py-3">
        <span className="display text-[30px] text-ink-3">{moneySymbol(cur)}</span>
        <input
          autoFocus
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ''))}
          placeholder="0"
          aria-label="Amount"
          className="display w-full bg-transparent text-[44px] leading-none text-ink outline-none placeholder:text-ink-3"
        />
      </label>
      {kind === 'expense' ? (
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink-2">Category</p>
          <div className="flex flex-wrap gap-1.5">
            {s.categories.map((c) => (
              <Chip key={c.id} active={category === c.id} onClick={() => setCategory(c.id)}>
                <span style={{ color: tone(c.tone) }}>
                  <Icon name={c.icon} size={14} />
                </span>
                {c.name}
              </Chip>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink-2">From</p>
          <div className="flex flex-wrap gap-1.5">
            {INCOME.map((x) => (
              <Chip key={x} active={source === x} onClick={() => setSource(x)}>
                {x}
              </Chip>
            ))}
          </div>
        </div>
      )}
      <div className="grid grid-cols-[1fr_auto] gap-3">
        <Field label="Note">
          <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder={kind === 'expense' ? 'Lunch with Omar' : 'December salary'} />
        </Field>
        <Field label="Date">
          <TextInput type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value || todayISO())} />
        </Field>
      </div>
    </Form>
  )
}

/* ───────── goals ───────── */
function GoalForm({ onDone }: FormProps) {
  const addGoal = useStore((s) => s.addGoal)
  const showToast = useUI((u) => u.showToast)
  const [title, setTitle] = useState('')
  const [area, setArea] = useState<AreaId>('growth')
  const [deadline, setDeadline] = useState(addDaysISO(todayISO(), 90))
  const [type, setType] = useState<'steps' | 'number'>('steps')
  const [steps, setSteps] = useState('')
  const [target, setTarget] = useState('')
  const [current, setCurrent] = useState('0')
  const [unit, setUnit] = useState('')
  const stepList = steps.split('\n').map((x) => x.trim()).filter(Boolean)
  const ok = title.trim() && deadline > todayISO() && (type === 'steps' ? stepList.length > 0 : n(target) > 0)
  return (
    <Form
      submit="Add goal"
      disabled={!ok}
      onSubmit={() => {
        addGoal({
          title: title.trim(),
          area,
          deadline,
          steps: type === 'steps' ? stepList.map((t) => ({ id: Math.random().toString(36).slice(2), title: t, done: false })) : [],
          metric: type === 'number' ? { target: n(target), current: n(current), unit: unit.trim() || 'times' } : undefined,
        })
        showToast('Goal added. Find its flag on the mountain.')
        onDone()
      }}
    >
      <Field label="What do you want to do?">
        <TextInput autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Run a half marathon" />
      </Field>
      <div>
        <p className="mb-1.5 text-[13px] font-medium text-ink-2">Area of life</p>
        <AreaChoice value={area} onChange={setArea} />
      </div>
      <Field label="By when?">
        <TextInput type="date" value={deadline} min={addDaysISO(todayISO(), 1)} onChange={(e) => setDeadline(e.target.value)} />
      </Field>
      <Segmented
        label="How to measure it"
        className="w-full"
        value={type}
        onChange={setType}
        options={[
          { value: 'steps', label: 'A list of steps' },
          { value: 'number', label: 'A number' },
        ]}
      />
      {type === 'steps' ? (
        <Field label="Steps, one per line">
          <textarea
            value={steps}
            onChange={(e) => setSteps(e.target.value)}
            rows={4}
            placeholder={'Run 5 km\nRun 10 km\nSign up for the race'}
            className="well w-full resize-none rounded-xl p-3 text-[15px] text-ink outline-none placeholder:text-ink-3"
          />
        </Field>
      ) : (
        <div className="grid grid-cols-3 gap-3">
          <Field label="Start at">
            <TextInput inputMode="numeric" value={current} onChange={(e) => setCurrent(e.target.value)} />
          </Field>
          <Field label="Target">
            <TextInput inputMode="numeric" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="52" />
          </Field>
          <Field label="Unit">
            <TextInput value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="calls" />
          </Field>
        </div>
      )}
    </Form>
  )
}

/* ───────── jars ───────── */
function JarForm({ onDone }: FormProps) {
  const s = useStore()
  const showToast = useUI((u) => u.showToast)
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')
  const [start, setStart] = useState('')
  const [deadline, setDeadline] = useState('')
  const [t, setT] = useState(((s.jars.length + 1) % 8) + 1)
  return (
    <Form
      submit="Make the jar"
      disabled={!name.trim() || !(n(target) > 0)}
      onSubmit={() => {
        s.addJar({ name: name.trim(), target: n(target), tone: t, deadline: deadline || undefined, deposits: n(start) > 0 ? [{ date: todayISO(), amount: n(start) }] : [] })
        showToast(`“${name.trim()}” jar is ready`)
        onDone()
      }}
    >
      <Field label="Saving for">
        <TextInput autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="A new phone" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={`Target (${s.profile.currency})`}>
          <TextInput inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="20000" />
        </Field>
        <Field label="Already saved">
          <TextInput inputMode="decimal" value={start} onChange={(e) => setStart(e.target.value)} placeholder="0" />
        </Field>
      </div>
      <Field label="Fill it by (optional)" hint="With a date, Tally works out how much to put in each month.">
        <TextInput type="date" value={deadline} min={addDaysISO(todayISO(), 1)} onChange={(e) => setDeadline(e.target.value)} />
      </Field>
      <div>
        <p className="mb-1.5 text-[13px] font-medium text-ink-2">Lid colour</p>
        <ToneChoice value={t} onChange={setT} />
      </div>
    </Form>
  )
}

/* ───────── books ───────── */
function BookForm({ onDone }: FormProps) {
  const addBook = useStore((s) => s.addBook)
  const startBook = useStore((s) => s.startBook)
  const showToast = useUI((u) => u.showToast)
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [pages, setPages] = useState('')
  const [status, setStatus] = useState<Book['status']>('next')
  const [t, setT] = useState(3)
  return (
    <Form
      submit="Add book"
      disabled={!title.trim() || !(n(pages) > 0)}
      onSubmit={() => {
        const today = todayISO()
        addBook({
          title: title.trim(),
          author: author.trim() || 'Unknown author',
          pages: Math.round(n(pages)),
          page: status === 'done' ? Math.round(n(pages)) : 0,
          status: status === 'reading' ? 'next' : status,
          tone: t,
          finished: status === 'done' ? today : undefined,
        })
        if (status === 'reading') {
          const b = useStore.getState().books.at(-1)
          if (b) startBook(b.id)
        }
        showToast(`“${title.trim()}” is on your shelf`)
        onDone()
      }}
    >
      <Field label="Title">
        <TextInput autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="The Cairo Trilogy" />
      </Field>
      <div className="grid grid-cols-[1fr_110px] gap-3">
        <Field label="Author">
          <TextInput value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Naguib Mahfouz" />
        </Field>
        <Field label="Pages">
          <TextInput inputMode="numeric" value={pages} onChange={(e) => setPages(e.target.value)} placeholder="320" />
        </Field>
      </div>
      <Segmented
        label="Status"
        className="w-full"
        value={status}
        onChange={setStatus}
        options={[
          { value: 'reading', label: 'Reading now' },
          { value: 'next', label: 'Up next' },
          { value: 'done', label: 'Finished' },
        ]}
      />
      <div>
        <p className="mb-1.5 text-[13px] font-medium text-ink-2">Cover colour</p>
        <ToneChoice value={t} onChange={setT} />
      </div>
    </Form>
  )
}

/* ───────── habits, streaks, supplements, categories ───────── */
function HabitForm({ onDone }: FormProps) {
  const addHabit = useStore((s) => s.addHabit)
  const [name, setName] = useState('')
  const [area, setArea] = useState<AreaId>('health')
  const [icon, setIcon] = useState('stretch')
  return (
    <Form
      submit="Add habit"
      disabled={!name.trim()}
      onSubmit={() => {
        addHabit({ name: name.trim(), area, icon })
        onDone()
      }}
    >
      <Field label="Habit">
        <TextInput autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Walk after lunch" />
      </Field>
      <div>
        <p className="mb-1.5 text-[13px] font-medium text-ink-2">Area of life</p>
        <AreaChoice value={area} onChange={setArea} />
      </div>
      <div>
        <p className="mb-1.5 text-[13px] font-medium text-ink-2">Icon</p>
        <IconChoice choices={HABIT_ICON_CHOICES} value={icon} onChange={setIcon} />
      </div>
    </Form>
  )
}

function StreakForm({ onDone }: FormProps) {
  const addStreak = useStore((s) => s.addStreak)
  const [name, setName] = useState('')
  const [since, setSince] = useState(todayISO())
  const [icon, setIcon] = useState('cookie')
  return (
    <Form
      submit="Start counting"
      disabled={!name.trim()}
      onSubmit={() => {
        addStreak({ name: name.trim(), since, icon })
        onDone()
      }}
    >
      <Field label="What are you taking a break from?" hint="Name it the way you’d say it, like “Sugar-free” or “No phone in bed”.">
        <TextInput autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Sugar-free" />
      </Field>
      <Field label="Started on">
        <TextInput type="date" value={since} max={todayISO()} onChange={(e) => setSince(e.target.value || todayISO())} />
      </Field>
      <div>
        <p className="mb-1.5 text-[13px] font-medium text-ink-2">Icon</p>
        <IconChoice choices={STREAK_ICON_CHOICES} value={icon} onChange={setIcon} />
      </div>
    </Form>
  )
}

function SupplementForm({ onDone }: FormProps) {
  const addSupplement = useStore((s) => s.addSupplement)
  const count = useStore((s) => s.supplements.length)
  const [name, setName] = useState('')
  const [dose, setDose] = useState('')
  const [t, setT] = useState((count % 8) + 1)
  return (
    <Form
      submit="Add supplement"
      disabled={!name.trim()}
      onSubmit={() => {
        addSupplement({ name: name.trim(), dose: dose.trim() || '1 a day', tone: t })
        onDone()
      }}
    >
      <Field label="Name">
        <TextInput autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Vitamin D" />
      </Field>
      <Field label="Dose">
        <TextInput value={dose} onChange={(e) => setDose(e.target.value)} placeholder="1000 IU" />
      </Field>
      <div>
        <p className="mb-1.5 text-[13px] font-medium text-ink-2">Colour</p>
        <ToneChoice value={t} onChange={setT} />
      </div>
    </Form>
  )
}

function CategoryForm({ onDone }: FormProps) {
  const cats = useStore((s) => s.categories)
  const addCategory = useStore((s) => s.addCategory)
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('gift')
  const used = new Set(cats.map((c) => c.tone))
  const free = [1, 2, 3, 4, 5, 6, 7, 8].find((t) => !used.has(t))
  if (!free)
    return <p className="text-[14px] text-ink-2">You have 8 categories, the most a chart can show clearly. Remove one in Me to add another.</p>
  return (
    <Form
      submit="Add category"
      disabled={!name.trim()}
      onSubmit={() => {
        addCategory({ name: name.trim(), icon, tone: free })
        onDone()
      }}
    >
      <Field label="Name">
        <TextInput autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Gifts" />
      </Field>
      <div>
        <p className="mb-1.5 text-[13px] font-medium text-ink-2">Icon</p>
        <IconChoice choices={CATEGORY_ICON_CHOICES} value={icon} onChange={setIcon} />
      </div>
    </Form>
  )
}

/* ───────── a day in the year (mood + note) ───────── */
function DayForm({ start, onDone }: { start: string; onDone: () => void }) {
  const s = useStore()
  const [date, setDate] = useState(start)
  useEffect(() => setDate(start), [start])
  const log = s.days[date]
  const [mood, setMood] = useState<Mood | undefined>(log?.mood)
  const [note, setNote] = useState(log?.note ?? '')
  useEffect(() => {
    setMood(s.days[date]?.mood)
    setNote(s.days[date]?.note ?? '')
  }, [date, s.days])
  const today = todayISO()
  return (
    <Form
      submit="Save day"
      onSubmit={() => {
        s.setMood(date, mood, note.trim())
        onDone()
      }}
    >
      <div className="well flex items-center justify-between rounded-2xl p-1.5">
        <IconButton label="Previous day" onClick={() => setDate(addDaysISO(date, -1))}>
          <ChevronLeft size={18} />
        </IconButton>
        <p className="text-[15px] font-medium text-ink">{date === today ? 'Today' : fmtDay(date, 'EEEE d MMMM yyyy')}</p>
        <IconButton label="Next day" disabled={date >= today} className="disabled:opacity-30" onClick={() => setDate(addDaysISO(date, 1))}>
          <ChevronRight size={18} />
        </IconButton>
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {MOODS.map((m, i) => {
          const F = MOOD_ICONS[i]
          const on = mood === m.v
          return (
            <button
              key={m.v}
              type="button"
              aria-pressed={on}
              onClick={() => setMood(on ? undefined : (m.v as Mood))}
              className={clsx('flex flex-col items-center gap-1.5 rounded-2xl border px-1 py-2.5 transition', on ? 'border-transparent' : 'border-line text-ink-2')}
              style={on ? { background: `var(--mood-${m.v})`, color: `var(--mood-ink-${m.v})` } : undefined}
            >
              <F size={22} />
              <span className="text-[12px]">{m.label}</span>
            </button>
          )
        })}
      </div>
      <Field label="A note for this day">
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          placeholder="What happened?"
          className="well w-full resize-none rounded-xl p-3 text-[15px] text-ink outline-none placeholder:text-ink-3"
        />
      </Field>
    </Form>
  )
}
