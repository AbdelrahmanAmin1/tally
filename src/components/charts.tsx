import clsx from 'clsx'
import { type ReactNode, useState } from 'react'

const clamp01 = (x: number) => Math.max(0, Math.min(1, x))

/* ───────── progress ring ───────── */
export function Ring({
  value,
  size = 120,
  stroke = 10,
  color = 'var(--accent)',
  children,
  label,
  className,
}: {
  value: number
  size?: number
  stroke?: number
  color?: string
  children?: ReactNode
  label: string
  className?: string
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const v = clamp01(value)
  return (
    <div role="img" aria-label={label} className={clsx('relative inline-grid shrink-0 place-items-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        {v > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - v)}
            style={{ transition: 'stroke-dashoffset .8s cubic-bezier(.2,.9,.25,1)' }}
          />
        )}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  )
}

/* ───────── bars with a hover/tap readout ───────── */
export interface BarDatum {
  key: string
  label: string
  value: number
  hint?: string
}
export function Bars({
  data,
  height = 72,
  color = 'var(--accent)',
  goal,
  format = (n: number) => String(Math.round(n)),
  highlight,
  axis,
  label,
  className,
}: {
  data: BarDatum[]
  height?: number
  color?: string
  goal?: number
  format?: (n: number) => string
  highlight?: string
  axis?: (d: BarDatum, i: number) => string | null
  label: string
  className?: string
}) {
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(goal ?? 0, ...data.map((d) => d.value), 1)
  const active = hover != null ? data[hover] : null
  return (
    <div className={clsx('relative select-none', className)} role="img" aria-label={label}>
      <div className="relative flex items-end gap-[2px]" style={{ height }} onMouseLeave={() => setHover(null)}>
        {goal != null && goal > 0 && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-line-2"
            style={{ bottom: `${(goal / max) * 100}%` }}
          />
        )}
        {data.map((d, i) => {
          const h = d.value > 0 ? Math.max(4, (d.value / max) * height) : 2
          const on = highlight ? d.key === highlight : i === data.length - 1
          return (
            <button
              key={d.key}
              type="button"
              tabIndex={-1}
              aria-hidden
              onMouseEnter={() => setHover(i)}
              onClick={() => setHover(hover === i ? null : i)}
              className="relative flex h-full min-w-[3px] flex-1 items-end justify-center"
            >
              <span
                className="block w-full max-w-[22px] rounded-t-[4px] transition-[height,opacity] duration-500"
                style={{
                  height: h,
                  background: d.value > 0 ? color : 'var(--line)',
                  opacity: hover === i || on ? 1 : hover != null ? 0.35 : 0.72,
                }}
              />
            </button>
          )
        })}
      </div>
      {axis && (
        <div className="mt-1.5 flex gap-[2px] text-[10.5px] text-ink-3" aria-hidden>
          {data.map((d, i) => (
            <span key={d.key} className="min-w-[3px] flex-1 text-center">
              {axis(d, i)}
            </span>
          ))}
        </div>
      )}
      {active && (
        <div className="pointer-events-none absolute -top-9 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg border border-line bg-panel-solid px-2.5 py-1 text-[12px] text-ink shadow-lg">
          <span className="text-ink-2">{active.label}</span> <span className="num font-semibold">{format(active.value)}</span>
          {active.hint && <span className="text-ink-3"> {active.hint}</span>}
        </div>
      )}
    </div>
  )
}

/* ───────── donut with 2px gaps between slices ───────── */
export interface Slice {
  id: string
  label: string
  value: number
  color: string
}
export function Donut({
  data,
  size = 200,
  thickness = 22,
  active,
  onActive,
  children,
  label,
}: {
  data: Slice[]
  size?: number
  thickness?: number
  active?: string | null
  onActive?: (id: string | null) => void
  children?: ReactNode
  label: string
}) {
  const total = data.reduce((a, d) => a + d.value, 0)
  const r = (size - thickness - 6) / 2
  const c = 2 * Math.PI * r
  const gap = data.length > 1 ? 2.5 : 0
  let offset = 0
  return (
    <div role="img" aria-label={label} className="relative mx-auto shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" onMouseLeave={() => onActive?.(null)}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={thickness} opacity={total ? 0 : 1} />
        {total > 0 &&
          data.map((d) => {
            const len = (d.value / total) * c
            const dash = Math.max(0.5, len - gap)
            const el = (
              <circle
                key={d.id}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={d.color}
                strokeWidth={active === d.id ? thickness + 6 : thickness}
                strokeDasharray={`${dash} ${c - dash}`}
                strokeDashoffset={-offset}
                opacity={active && active !== d.id ? 0.35 : 1}
                style={{ transition: 'stroke-width .2s, opacity .2s', cursor: 'pointer' }}
                onMouseEnter={() => onActive?.(d.id)}
                onClick={() => onActive?.(active === d.id ? null : d.id)}
              />
            )
            offset += len
            return el
          })}
      </svg>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  )
}

/* ───────── half-circle gauge ───────── */
export function Gauge({
  value,
  size = 220,
  stroke = 14,
  color = 'var(--accent)',
  children,
  label,
}: {
  value: number
  size?: number
  stroke?: number
  color?: string
  children?: ReactNode
  label: string
}) {
  const r = (size - stroke) / 2
  const cy = size / 2
  const len = Math.PI * r
  const v = clamp01(value)
  const arc = `M ${stroke / 2} ${cy} A ${r} ${r} 0 0 1 ${size - stroke / 2} ${cy}`
  const ticks = Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI + (i / 12) * Math.PI
    const r1 = r - stroke / 2 - 6
    const r2 = r1 - (i % 3 === 0 ? 8 : 4)
    return { x1: size / 2 + r1 * Math.cos(a), y1: cy + r1 * Math.sin(a), x2: size / 2 + r2 * Math.cos(a), y2: cy + r2 * Math.sin(a) }
  })
  return (
    <div role="img" aria-label={label} className="relative mx-auto" style={{ width: size, height: size / 2 + stroke }}>
      <svg width={size} height={size / 2 + stroke} aria-hidden>
        <path d={arc} fill="none" stroke="var(--line)" strokeWidth={stroke} strokeLinecap="round" />
        {v > 0 && (
          <path
            d={arc}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={len}
            strokeDashoffset={len * (1 - v)}
            style={{ transition: 'stroke-dashoffset .8s cubic-bezier(.2,.9,.25,1)' }}
          />
        )}
        {ticks.map((t, i) => (
          <line key={i} {...t} stroke="var(--text-3)" strokeWidth={i % 3 === 0 ? 1.5 : 1} strokeLinecap="round" opacity={0.6} />
        ))}
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">{children}</div>
    </div>
  )
}

/* ───────── life-balance wheel ───────── */
export function Wheel({
  items,
  size = 280,
  label,
}: {
  items: { id: string; label: string; score: number | null; color: string }[]
  size?: number
  label: string
}) {
  const cx = size / 2
  const R = size / 2 - 26
  const inner = 16
  const pad = 52
  const n = items.length
  const step = (2 * Math.PI) / n
  const gapA = 0.035
  const wedge = (a0: number, a1: number, r0: number, r1: number) => {
    const p = (a: number, r: number) => `${cx + r * Math.cos(a)} ${cx + r * Math.sin(a)}`
    const large = a1 - a0 > Math.PI ? 1 : 0
    return `M ${p(a0, r0)} L ${p(a0, r1)} A ${r1} ${r1} 0 ${large} 1 ${p(a1, r1)} L ${p(a1, r0)} A ${r0} ${r0} 0 ${large} 0 ${p(a0, r0)} Z`
  }
  return (
    <svg role="img" aria-label={label} viewBox={`${-pad} -14 ${size + pad * 2} ${size + 28}`} className="mx-auto block w-full max-w-[360px]">
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <circle key={f} cx={cx} cy={cx} r={inner + (R - inner) * f} fill="none" stroke="var(--line)" strokeDasharray={f === 1 ? undefined : '2 4'} />
      ))}
      {items.map((it, i) => {
        const a0 = -Math.PI / 2 + i * step + gapA
        const a1 = -Math.PI / 2 + (i + 1) * step - gapA
        const am = (a0 + a1) / 2
        const s = it.score
        const lx = cx + (R + 12) * Math.cos(am)
        const ly = cx + (R + 12) * Math.sin(am)
        return (
          <g key={it.id}>
            {s == null ? (
              <path d={wedge(a0, a1, inner, R)} fill="none" stroke={it.color} strokeDasharray="3 4" opacity={0.6} />
            ) : (
              <path d={wedge(a0, a1, inner, inner + (R - inner) * Math.max(0.04, s))} fill={it.color} opacity={0.92}>
                <title>{`${it.label}: ${Math.round(s * 100)}%`}</title>
              </path>
            )}
            <text
              x={lx}
              y={ly}
              textAnchor={Math.abs(Math.cos(am)) < 0.3 ? 'middle' : Math.cos(am) > 0 ? 'start' : 'end'}
              dominantBaseline="middle"
              fontSize="12"
              fill="var(--text-2)"
            >
              {it.label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
