import clsx from 'clsx'
import { AlertTriangle, CheckCircle2, CircleDot, Clock3, TrendingUp, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import {
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  useEffect,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import type { PaceStatus } from '../lib/calc'
import { useUI } from '../store/useStore'

/* ───────── surfaces ───────── */
export function Panel({ className, children, ...rest }: HTMLAttributes<HTMLElement>) {
  return (
    <section className={clsx('panel rounded-[22px] p-4 sm:p-5', className)} {...rest}>
      {children}
    </section>
  )
}

export function PanelHead({
  title,
  sub,
  action,
  icon,
  className,
}: {
  title: ReactNode
  sub?: ReactNode
  action?: ReactNode
  icon?: ReactNode
  className?: string
}) {
  return (
    <div className={clsx('mb-4 flex items-start gap-3', className)}>
      <div className="min-w-0 flex-1">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold leading-tight text-ink">
          {icon && <span className="text-ink-3">{icon}</span>}
          {title}
        </h2>
        {sub && <p className="mt-1 text-[13px] leading-snug text-ink-2">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

export function ScreenHeader({ title, sub, action }: { title: string; sub?: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
      <div>
        <h1 className="display text-[46px] text-ink sm:text-[56px]">{title}</h1>
        {sub && <div className="mt-2 text-[14px] text-ink-2">{sub}</div>}
      </div>
      {action}
    </header>
  )
}

/* ───────── controls ───────── */
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'accent' | 'soft' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
}
export function Button({ variant = 'soft', size = 'md', className, ...rest }: BtnProps) {
  return (
    <button
      type="button"
      className={clsx(
        'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full font-medium transition-[background,transform,opacity] active:scale-[0.97] disabled:opacity-45',
        size === 'sm' && 'h-8 px-3 text-[13px]',
        size === 'md' && 'h-10 px-4 text-[14px]',
        size === 'lg' && 'h-12 px-5 text-[15px]',
        variant === 'accent' && 'bg-accent font-semibold text-on-accent hover:brightness-105',
        variant === 'soft' && 'well text-ink hover:bg-line',
        variant === 'ghost' && 'text-ink-2 hover:bg-wash hover:text-ink',
        variant === 'danger' && 'border border-[color-mix(in_oklab,var(--bad)_45%,transparent)] text-bad-text hover:bg-[color-mix(in_oklab,var(--bad)_12%,transparent)]',
        className,
      )}
      {...rest}
    />
  )
}

export function IconButton({
  label,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={clsx(
        'grid size-9 shrink-0 place-items-center rounded-full text-ink-2 transition hover:bg-wash hover:text-ink active:scale-95',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Chip({
  active,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={clsx(
        'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] transition active:scale-[0.97]',
        active
          ? 'border-[color-mix(in_oklab,var(--accent)_55%,transparent)] bg-[color-mix(in_oklab,var(--accent)_18%,transparent)] text-ink'
          : 'border-line text-ink-2 hover:border-line-2 hover:text-ink',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  className,
  label,
}: {
  options: { value: T; label: ReactNode }[]
  value: T
  onChange: (v: T) => void
  className?: string
  label: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className={clsx('well inline-flex rounded-full p-1', className)}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={clsx(
            'h-8 flex-1 whitespace-nowrap rounded-full px-3 text-[13px] transition',
            o.value === value ? 'bg-panel-solid font-medium text-ink shadow-sm' : 'text-ink-2 hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

const fieldCls =
  'well h-11 w-full rounded-xl px-3 text-[15px] text-ink outline-none transition placeholder:text-ink-3 focus:border-[color-mix(in_oklab,var(--accent)_60%,transparent)]'

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-ink-2">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[12px] text-ink-3">{hint}</span>}
    </label>
  )
}

export function TextInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={clsx(fieldCls, className)} {...rest} />
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={clsx(fieldCls, 'appearance-none bg-[length:12px] pr-8', className)} {...rest}>
      {children}
    </select>
  )
}

/** A button that asks for a second tap before doing something destructive. */
export function ConfirmButton({
  onConfirm,
  children,
  confirmText = 'Tap again to confirm',
  ...rest
}: Omit<BtnProps, 'onClick'> & { onConfirm: () => void; confirmText?: string }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = window.setTimeout(() => setArmed(false), 3000)
    return () => window.clearTimeout(t)
  }, [armed])
  return (
    <Button
      {...rest}
      onClick={() => {
        if (armed) {
          setArmed(false)
          onConfirm()
        } else setArmed(true)
      }}
    >
      {armed ? confirmText : children}
    </Button>
  )
}

/* ───────── data bits ───────── */
export function ProgressBar({
  value,
  expected,
  color = 'var(--accent)',
  className,
  height = 8,
  label,
}: {
  value: number
  expected?: number
  color?: string
  className?: string
  height?: number
  label?: string
}) {
  const v = Math.max(0, Math.min(1, value))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      className={clsx('relative w-full rounded-full', className)}
      style={{ height, background: 'var(--line)' }}
    >
      <div
        className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-700 ease-[cubic-bezier(.2,.9,.25,1)]"
        style={{ width: `${v * 100}%`, background: color, minWidth: v > 0 ? height : 0 }}
      />
      {expected != null && expected > 0 && expected < 1 && (
        <div
          title="Where you’d be on an even pace"
          className="absolute -top-1 -bottom-1 w-[2px] rounded-full bg-ink"
          style={{ left: `calc(${expected * 100}% - 1px)` }}
        />
      )}
    </div>
  )
}

const STATUS: Record<PaceStatus, { label: string; color: string; Icon: typeof CheckCircle2 }> = {
  done: { label: 'Done', color: 'var(--good)', Icon: CheckCircle2 },
  ahead: { label: 'Ahead', color: 'var(--good)', Icon: TrendingUp },
  'on-track': { label: 'On track', color: 'var(--good)', Icon: CircleDot },
  behind: { label: 'Behind', color: 'var(--warn)', Icon: Clock3 },
  overdue: { label: 'Overdue', color: 'var(--bad)', Icon: AlertTriangle },
}
export function StatusPill({ status, className }: { status: PaceStatus; className?: string }) {
  const s = STATUS[status]
  return (
    <span className={clsx('inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-0.5 text-[12.5px] text-ink', className)}>
      <s.Icon size={14} style={{ color: s.color }} aria-hidden />
      {s.label}
    </span>
  )
}

/**
 * Tally counter: each digit sits on a strip of 0–9 and rolls to its new value
 * when the number changes. Characters are keyed from the right so the ones
 * digit stays the ones digit when the number grows.
 */
export function Odo({ value, className }: { value: string; className?: string }) {
  const chars = value.split('')
  const n = chars.length
  return (
    <span className={clsx('odo', className)}>
      <span className="sr-only">{value}</span>
      {chars.map((ch, i) => {
        const key = n - i
        if (ch >= '0' && ch <= '9') {
          const d = Number(ch)
          return (
            <span key={key} className="odo-col select-none" aria-hidden>
              <span className="odo-strip" style={{ transform: `translateY(-${d}em)` }}>
                {DIGITS.map((x) => (
                  <span key={x}>{x}</span>
                ))}
              </span>
            </span>
          )
        }
        return (
          <span key={key} className="odo-ch select-none" aria-hidden>
            {ch === ' ' ? '\u00a0' : ch}
          </span>
        )
      })}
    </span>
  )
}
const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

export function Stat({
  label,
  value,
  sub,
  className,
  valueClassName = 'text-[30px]',
}: {
  label: ReactNode
  value: ReactNode
  sub?: ReactNode
  className?: string
  valueClassName?: string
}) {
  return (
    <div className={clsx('min-w-0', className)}>
      <p className="text-[12.5px] text-ink-2">{label}</p>
      <p className={clsx('display mt-1 text-ink', valueClassName)}>{value}</p>
      {sub && <p className="mt-1 text-[12px] leading-snug text-ink-3">{sub}</p>}
    </div>
  )
}

export function Dot({ color, className }: { color: string; className?: string }) {
  return <span aria-hidden className={clsx('inline-block size-2.5 shrink-0 rounded-full', className)} style={{ background: color }} />
}

/* ───────── overlays ───────── */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <motion.button
            type="button"
            aria-label="Close"
            className="absolute inset-0 cursor-default bg-[rgb(5_8_22/0.5)] backdrop-blur-[3px]"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="relative max-h-[90dvh] w-full overflow-y-auto rounded-t-[28px] border border-line bg-panel-solid p-5 pb-[calc(20px+env(safe-area-inset-bottom))] shadow-2xl sm:max-w-[460px] sm:rounded-[28px] sm:p-6"
            initial={{ y: 48, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 48, opacity: 0 }}
            transition={{ type: 'spring', damping: 32, stiffness: 420 }}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="display text-[32px] text-ink">{title}</h2>
              <IconButton label="Close" onClick={onClose} className="well">
                <X size={18} />
              </IconButton>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export function Toaster() {
  const toast = useUI((s) => s.toast)
  const [visible, setVisible] = useState<typeof toast>(null)
  useEffect(() => {
    if (!toast) return
    setVisible(toast)
    const t = window.setTimeout(() => setVisible(null), 2800)
    return () => window.clearTimeout(t)
  }, [toast])
  return createPortal(
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(96px+env(safe-area-inset-bottom))] z-[60] flex justify-center px-4 lg:bottom-8">
      <AnimatePresence>
        {visible && (
          <motion.div
            key={visible.id}
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 16, opacity: 0 }}
            className="rounded-full border border-line bg-panel-solid px-4 py-2.5 text-[14px] text-ink shadow-xl"
          >
            {visible.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>,
    document.body,
  )
}
