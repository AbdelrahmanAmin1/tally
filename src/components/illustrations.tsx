import clsx from 'clsx'
import { getDaysInMonth } from 'date-fns'
import { AnimatePresence, motion } from 'motion/react'
import type { ReactNode } from 'react'
import { moodLabel, tone } from '../lib/calc'
import { fmtDay } from '../lib/date'
import { useElementWidth, useMediaQuery } from '../lib/hooks'
import { skyAt } from '../lib/sun'
import type { Book, DayLog, ISODate } from '../store/types'

/* ───────── helpers ───────── */
const rand = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}
function mixHex(a: string, b: string, t: number) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const A = p(a)
  const B = p(b)
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('')
}
type Pt = [number, number]
/** Point at fraction f (0–1) along a polyline, by length. */
function along(points: Pt[], f: number): Pt {
  const segs = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]))
  const total = segs.reduce((a, b) => a + b, 0)
  let target = Math.max(0, Math.min(1, f)) * total
  for (let i = 0; i < segs.length; i++) {
    if (target <= segs[i] || i === segs.length - 1) {
      const t = segs[i] ? Math.min(1, target / segs[i]) : 0
      return [points[i][0] + (points[i + 1][0] - points[i][0]) * t, points[i][1] + (points[i + 1][1] - points[i][1]) * t]
    }
    target -= segs[i]
  }
  return points[points.length - 1]
}
/** The polyline up to fraction f. */
function partial(points: Pt[], f: number): Pt[] {
  if (f <= 0) return [points[0]]
  const end = along(points, f)
  const out: Pt[] = [points[0]]
  const segs = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]))
  const total = segs.reduce((a, b) => a + b, 0)
  let acc = 0
  for (let i = 0; i < segs.length; i++) {
    acc += segs[i]
    if (acc / total < f) out.push(points[i + 1])
    else break
  }
  out.push(end)
  return out
}
const toPath = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')

/* ───────── the sky band: follows the real time of day ───────── */
const STARS = Array.from({ length: 48 }, (_, i) => ({
  x: rand(i) * 100,
  y: rand(i + 99) * 64,
  s: rand(i + 7) < 0.15 ? 2.6 : rand(i + 7) < 0.55 ? 1.7 : 1.1,
  d: rand(i + 3) * 4,
}))

export function SkyBand({
  now,
  latitude,
  children,
  className,
}: {
  now: Date
  latitude: number
  children: ReactNode
  className?: string
}) {
  const sky = skyAt(now, latitude)
  const wide = useMediaQuery('(min-width: 768px)')
  const a = sky.arc
  // On wide screens the sun keeps to the right, clear of the greeting.
  const arcPath = wide ? 'M52 82 Q74.5 -46 97 82' : 'M6 78 Q50 -42 94 78'
  const x = wide ? 52 + a * 45 : 6 + a * 88
  const y = wide ? 82 - 256 * a * (1 - a) : 78 - 240 * a * (1 - a)
  const hillBack = mixHex(sky.mid, '#060a1c', 0.5)
  const hillFront = mixHex(sky.top, '#04071a', 0.6)
  return (
    <section
      className={clsx('relative isolate overflow-hidden rounded-[28px] text-white', className)}
      style={{ background: `linear-gradient(180deg, ${sky.top} 0%, ${sky.mid} 62%, ${sky.low} 100%)` }}
    >
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="absolute inset-0 transition-opacity duration-1000" style={{ opacity: sky.stars }}>
          {STARS.map((s, i) => (
            <span
              key={i}
              className="star absolute rounded-full bg-white"
              style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animationDelay: `${s.d}s` }}
            />
          ))}
        </div>
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path
            d={arcPath}
            fill="none"
            stroke="#fff"
            strokeOpacity={0.32}
            strokeWidth={1.3}
            strokeDasharray="2 6"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div className="absolute -translate-x-1/2 -translate-y-1/2 transition-[left,top] duration-1000" style={{ left: `${x}%`, top: `${y}%` }}>
          {sky.isDay ? (
            <div
              className="size-12 rounded-full"
              style={{
                background: 'radial-gradient(circle, #fffbea 0%, #ffe8a6 42%, #ffc861 66%, rgba(255,200,97,0) 70%)',
                boxShadow: '0 0 70px 22px rgba(255, 214, 140, .42)',
              }}
            />
          ) : (
            <div
              className="relative size-10 rounded-full"
              style={{ background: 'radial-gradient(circle at 38% 34%, #fffef5, #d8dcf3 72%)', boxShadow: '0 0 48px 12px rgba(200,212,255,.22)' }}
            >
              <span className="absolute inset-0 rounded-full" style={{ boxShadow: 'inset -9px -4px 0 0 rgba(14,22,58,.55)' }} />
            </div>
          )}
        </div>
        <svg className="absolute inset-x-0 bottom-0 h-[40%] w-full" viewBox="0 0 1200 200" preserveAspectRatio="none">
          <path d="M0 118 C 180 58, 330 70, 490 106 S 830 150, 990 88 S 1140 66, 1200 92 L1200 200 L0 200Z" fill={hillBack} opacity={0.8} />
          <path d="M0 158 C 170 116, 310 112, 470 140 S 770 186, 950 150 S 1120 118, 1200 138 L1200 200 L0 200Z" fill={hillFront} />
        </svg>
        <div className="absolute inset-0 bg-gradient-to-r from-[rgb(4_8_24/0.42)] via-[rgb(4_8_24/0.12)] to-transparent" />
      </div>
      <div className="relative [text-shadow:0_1px_14px_rgb(0_0_0/0.25)]">{children}</div>
    </section>
  )
}

/* ───────── water bottle ───────── */
const BOTTLE = 'M38 34 L82 34 L82 46 C82 55 100 60 100 80 L100 212 C100 226 90 234 76 234 L44 234 C30 234 20 226 20 212 L20 80 C20 60 38 55 38 46 Z'
export function Bottle({ pct, className }: { pct: number; className?: string }) {
  const p = Math.max(0, Math.min(1, pct))
  const top = 234 - p * 178
  const wave = 'M0 0 q15 -6 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 V260 H0 Z'
  return (
    <svg viewBox="0 0 120 240" className={clsx('h-auto', className)} aria-hidden>
      <defs>
        <clipPath id="bottle-clip">
          <path d={BOTTLE} />
        </clipPath>
        <linearGradient id="water-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fd2ff" />
          <stop offset="1" stopColor="#2b7ee2" />
        </linearGradient>
      </defs>
      <rect x="33" y="9" width="54" height="27" rx="8" fill="var(--accent)" />
      <rect x="33" y="27" width="54" height="5" fill="rgb(0 0 0 / .14)" />
      <path d={BOTTLE} fill="var(--wash)" />
      <g clipPath="url(#bottle-clip)">
        <g style={{ transform: `translateY(${top}px)`, transition: 'transform .9s cubic-bezier(.2,.9,.25,1)' }}>
          <g className="wave-back">
            <path d={wave} fill="#6fb9f5" opacity={0.55} transform="translate(-30 -3)" />
          </g>
          <g className="wave-front">
            <path d={wave} fill="url(#water-grad)" />
          </g>
        </g>
        <rect x="27" y="88" width="9" height="118" rx="4.5" fill="#fff" opacity={0.16} />
      </g>
      <path d={BOTTLE} fill="none" stroke="var(--line-2)" strokeWidth="2" />
      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1="90" x2="99" y1={234 - f * 178} y2={234 - f * 178} stroke="var(--text-3)" strokeWidth="1.5" strokeLinecap="round" />
      ))}
    </svg>
  )
}

/* ───────── savings jar ───────── */
const JAR = 'M40 40 C18 46 14 60 14 82 L14 160 C14 177 27 185 45 185 L115 185 C133 185 146 177 146 160 L146 82 C146 60 142 46 120 40 Z'
export function Jar({ pct, color, label, id }: { pct: number; color: string; label: string; id: string }) {
  const p = Math.max(0, Math.min(1, pct))
  const top = 184 - p * 138
  const rows: ReactNode[] = []
  for (let y = 180, row = 0; p > 0 && y > top - 6; y -= 7.5, row++) {
    for (let x = row % 2 ? 22 : 11; x < 152; x += 22) {
      rows.push(<ellipse key={`${row}-${x}`} cx={x} cy={y} rx={11} ry={4.6} fill={`url(#coin-${id})`} stroke="#a77a14" strokeWidth={0.8} />)
    }
  }
  return (
    <svg viewBox="0 0 160 192" className="h-auto w-full" aria-hidden>
      <defs>
        <clipPath id={`jar-clip-${id}`}>
          <path d={JAR} />
        </clipPath>
        <linearGradient id={`coin-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe089" />
          <stop offset="1" stopColor="#e2a92c" />
        </linearGradient>
      </defs>
      <path d={JAR} fill="var(--wash)" />
      <g clipPath={`url(#jar-clip-${id})`}>
        <rect x="0" y={top} width="160" height={190 - top} fill={color} opacity={0.22} style={{ transition: 'y .8s' }} />
        {rows}
        <rect x="24" y="70" width="8" height="96" rx="4" fill="#fff" opacity={0.18} />
      </g>
      <path d={JAR} fill="none" stroke="var(--line-2)" strokeWidth="2" />
      <rect x="34" y="8" width="92" height="24" rx="8" fill={color} />
      <rect x="34" y="24" width="92" height="8" rx="3" fill="rgb(0 0 0 / .16)" />
      <rect x="40" y="31" width="80" height="10" fill="var(--wash)" stroke="var(--line-2)" strokeWidth="1.5" />
      <g transform="translate(80 118)">
        <rect x="-44" y="-15" width="88" height="30" rx="9" fill="var(--panel-solid)" stroke="var(--line)" />
        <text textAnchor="middle" dominantBaseline="central" fontSize="13" fontWeight="600" fill="var(--text)">
          {label}
        </text>
      </g>
    </svg>
  )
}

/* ───────── the goal mountain ───────── */
const TRAIL: Pt[] = [
  [118, 304],
  [262, 284],
  [192, 252],
  [302, 228],
  [234, 198],
  [322, 172],
  [272, 142],
  [342, 118],
  [302, 94],
  [330, 52],
]
export function Mountain({
  goals,
  overall,
  onPick,
  labels = true,
}: {
  goals: { id: string; title: string; progress: number; color: string }[]
  overall: number
  onPick?: (id: string) => void
  labels?: boolean
}) {
  const flags = goals
    .map((g) => ({ ...g, pt: along(TRAIL, g.progress) }))
    .sort((a, b) => b.pt[1] - a.pt[1])
  const placed: { y: number; side: 1 | -1 }[] = []
  const me = along(TRAIL, overall)
  return (
    <svg viewBox="0 0 640 330" className="h-auto w-full" role="img" aria-label={`The climb: ${Math.round(overall * 100)}% of the way up`}>
      <defs>
        <linearGradient id="mtn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--text-3)" stopOpacity={0.55} />
          <stop offset="1" stopColor="var(--text-3)" stopOpacity={0.06} />
        </linearGradient>
      </defs>
      <circle cx="540" cy="70" r="52" fill="var(--accent)" opacity={0.12} />
      <circle cx="540" cy="70" r="26" fill="var(--accent)" opacity={0.75} />
      <path d="M0 330 L0 250 L100 180 L160 222 L262 130 L332 196 L430 108 L530 206 L640 142 L640 330 Z" fill="var(--line)" opacity={0.7} />
      <path d="M18 330 L150 192 L190 216 L330 42 L422 150 L462 134 L626 330 Z" fill="url(#mtn)" />
      <path d="M330 42 L297 83 L312 78 L322 93 L337 77 L351 89 L364 81 Z" fill="#fff" opacity={0.85} />
      <path d={toPath(TRAIL)} fill="none" stroke="var(--text-3)" strokeWidth="2" strokeDasharray="3 6" strokeLinecap="round" />
      <path d={toPath(partial(TRAIL, overall))} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(330 46)">
        <line x1="0" y1="0" x2="0" y2="-26" stroke="var(--text)" strokeWidth="2" />
        <path d="M0 -26 L18 -20 L0 -14 Z" fill="var(--accent)" />
      </g>
      {flags.map((f, i) => {
        const [x, y] = f.pt
        let side: 1 | -1 = x > 300 ? 1 : -1
        const clash = placed.find((p) => Math.abs(p.y - y) < 26 && p.side === side)
        if (clash) side = side === 1 ? -1 : 1
        placed.push({ y, side })
        const short = f.title.length > 22 ? f.title.slice(0, 21) + '…' : f.title
        return (
          <g key={f.id} className="cursor-pointer" onClick={() => onPick?.(f.id)}>
            <line x1={x} y1={y} x2={x} y2={y - 24} stroke="var(--text)" strokeWidth="1.8" />
            <path d={`M${x} ${y - 24} L${x + 16} ${y - 19} L${x} ${y - 14} Z`} fill={f.color} />
            <circle cx={x} cy={y} r={3} fill="var(--text)" />
            {labels && <text
              x={x + side * (side === 1 ? 22 : 8)}
              y={y - 18 + (i % 2 ? 2 : 0)}
              textAnchor={side === 1 ? 'start' : 'end'}
              fontSize="13"
              fill="var(--text)"
              style={{ paintOrder: 'stroke', stroke: 'var(--panel-solid)', strokeWidth: 4, strokeLinejoin: 'round' }}
            >
              {short} <tspan fontWeight="700">{Math.round(f.progress * 100)}%</tspan>
            </text>}
          </g>
        )
      })}
      <circle cx={me[0]} cy={me[1]} r={8} fill="var(--accent)" stroke="var(--panel-solid)" strokeWidth="3" />
    </svg>
  )
}

/* ───────── focus garden: a flower for every finished session ───────── */
export function Garden({ days, today }: { days: { date: ISODate; sessions: number; minutes: number; future: boolean }[]; today: ISODate }) {
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const fs = width ? Math.min(22, (12 * 700) / width) : 13
  return (
    <div ref={ref}>
    <svg viewBox="0 0 700 236" className="h-auto w-full" role="img" aria-label="Focus garden for this week">
      <path d="M0 182 C 120 172, 240 188, 350 180 S 580 172, 700 182 L700 236 L0 236 Z" fill="#4fae6c" opacity={0.42} />
      <rect x="0" y="194" width="700" height="42" fill="#6b4a36" opacity={0.42} />
      {days.map((d, i) => {
        const cx = 50 + i * 100
        const isToday = d.date === today
        const n = Math.min(6, d.sessions)
        return (
          <g key={d.date}>
            {isToday && <rect x={cx - 47} y={6} width={94} height={182} rx={16} fill="var(--wash)" stroke="var(--line)" />}
            <text x={cx} y={30} textAnchor="middle" fontSize={fs} fill="var(--text-2)" opacity={d.future ? 0.4 : 1}>
              {d.minutes ? (d.minutes >= 60 ? `${Math.floor(d.minutes / 60)}h ${d.minutes % 60 ? `${d.minutes % 60}m` : ''}` : `${d.minutes}m`) : ''}
            </text>
            <AnimatePresence initial={false}>
              {Array.from({ length: n }, (_, j) => {
                const dx = [-24, 0, 24, -12, 12, 0][j]
                const h = 52 + ((i * 7 + j * 13) % 5) * 12 + (j >= 3 ? 18 : 0)
                const x = cx + dx
                const base = 188
                const hy = base - h
                const petal = tone(((i + j * 3) % 8) + 1)
                return (
                  <motion.g
                    key={j}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    transition={{ type: 'spring', damping: 14, stiffness: 160 }}
                    style={{ originX: 0.5, originY: 1 }}
                  >
                    <path d={`M${x} ${base} C ${x - 6} ${base - h * 0.4}, ${x + 6} ${base - h * 0.7}, ${x} ${hy}`} stroke="#3f9b5f" strokeWidth="2.5" fill="none" />
                    <ellipse cx={x + 7} cy={base - h * 0.45} rx="7" ry="3.2" fill="#4fae6c" transform={`rotate(-30 ${x + 7} ${base - h * 0.45})`} />
                    {[0, 1, 2, 3, 4].map((k) => {
                      const a = (k / 5) * Math.PI * 2 - Math.PI / 2
                      return <circle key={k} cx={x + Math.cos(a) * 8} cy={hy + Math.sin(a) * 8} r={7} fill={petal} />
                    })}
                    <circle cx={x} cy={hy} r={5} fill="#ffd45e" />
                  </motion.g>
                )
              })}
            </AnimatePresence>
            {d.sessions > 6 && (
              <text x={cx + 30} y={176} fontSize="12" fill="var(--text-2)">
                +{d.sessions - 6}
              </text>
            )}
            <text x={cx} y={222} textAnchor="middle" fontSize={fs} fontWeight={isToday ? 700 : 500} fill="var(--text)" opacity={d.future ? 0.45 : 0.85}>
              {fmtDay(d.date, 'EEE')}
            </text>
          </g>
        )
      })}
    </svg>
    </div>
  )
}

/* ───────── step hill ───────── */
const cubic = (p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt => {
  const u = 1 - t
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ]
}
const RIDGE: Pt[] = [
  ...Array.from({ length: 20 }, (_, i) => cubic([10, 118], [70, 116], [96, 70], [166, 54], i / 19)),
  ...Array.from({ length: 16 }, (_, i) => cubic([166, 54], [222, 40], [262, 44], [298, 40], (i + 1) / 16)),
]
export function Hill({ pct }: { pct: number }) {
  const [x, y] = along(RIDGE, Math.min(1, pct))
  return (
    <svg viewBox="0 0 320 132" className="h-auto w-full" aria-hidden>
      <defs>
        <linearGradient id="hill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--c6)" stopOpacity={0.4} />
          <stop offset="1" stopColor="var(--c6)" stopOpacity={0.04} />
        </linearGradient>
      </defs>
      <path d={`${toPath(RIDGE)} L320 40 L320 132 L0 132 L0 118 Z`} fill="url(#hill)" />
      <path d={toPath(RIDGE)} fill="none" stroke="var(--text-3)" strokeWidth="2" strokeDasharray="2 6" strokeLinecap="round" />
      <path d={toPath(partial(RIDGE, Math.min(1, pct)))} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
      <line x1="298" y1="40" x2="298" y2="14" stroke="var(--text)" strokeWidth="2" />
      <path d="M298 14 L314 19 L298 24 Z" fill="var(--accent)" />
      <circle cx={x} cy={y} r="7" fill="var(--accent)" stroke="var(--panel-solid)" strokeWidth="3" style={{ transition: 'cx .8s, cy .8s' }} />
    </svg>
  )
}

/* ───────── books ───────── */
export function BookCover({ book, className }: { book: Pick<Book, 'title' | 'author' | 'tone'>; className?: string }) {
  return (
    <div
      className={clsx('relative flex shrink-0 flex-col justify-between overflow-hidden rounded-[5px_12px_12px_5px] p-3 text-white shadow-lg', className)}
      style={{ background: `linear-gradient(150deg, color-mix(in oklab, ${tone(book.tone)} 88%, white), ${tone(book.tone)} 55%, color-mix(in oklab, ${tone(book.tone)} 70%, black))` }}
    >
      <span aria-hidden className="absolute inset-y-0 left-0 w-2 bg-black/20" />
      <p className="display pl-1 text-[21px] leading-[1]">{book.title}</p>
      <p className="pl-1 text-[11px] leading-tight opacity-85">{book.author}</p>
    </div>
  )
}

export function Shelf({ books, onPick }: { books: Book[]; onPick?: (b: Book) => void }) {
  return (
    <div className="no-scrollbar -mx-1 overflow-x-auto px-1">
      <div className="flex min-w-max items-end gap-[5px] border-b-[7px] border-line-2 pb-0">
        {books.map((b, i) => {
          const h = 112 + (Math.round(rand(i + b.title.length) * 4) * 10)
          const w = Math.max(24, Math.min(42, Math.round(b.pages / 13)))
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => onPick?.(b)}
              title={`${b.title} by ${b.author}${b.status === 'next' ? ' (up next)' : b.status === 'reading' ? ' (reading now)' : ''}`}
              className={clsx('relative shrink-0 overflow-hidden rounded-t-[4px] text-left transition hover:-translate-y-1', b.status === 'next' && 'opacity-55')}
              style={{
                height: h,
                width: w,
                background: `linear-gradient(90deg, rgb(0 0 0 / .2), transparent 28%, rgb(255 255 255 / .14) 58%, rgb(0 0 0 / .16)), ${tone(b.tone)}`,
              }}
            >
              <span className="absolute inset-x-0 top-2 h-[3px] bg-white/35" />
              <span className="absolute inset-x-0 bottom-3 h-[3px] bg-white/35" />
              <span
                className="absolute left-1/2 top-1/2 max-h-[80%] -translate-x-1/2 -translate-y-1/2 overflow-hidden whitespace-nowrap text-[11px] font-medium text-white [writing-mode:vertical-rl]"
                style={{ textOverflow: 'ellipsis' }}
              >
                {b.title}
              </span>
              {b.status === 'reading' && <span className="absolute right-1 top-0 h-6 w-2 bg-accent [clip-path:polygon(0_0,100%_0,100%_100%,50%_80%,0_100%)]" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ───────── year in pixels ───────── */
const MONTH_LETTERS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
export function YearPixels({
  year,
  days,
  today,
  onPick,
}: {
  year: number
  days: Record<ISODate, DayLog>
  today: ISODate
  onPick: (date: ISODate) => void
}) {
  return (
    <div
      className="grid gap-[3px] text-[10.5px] text-ink-3"
      style={{ gridTemplateColumns: 'minmax(14px, 20px) repeat(31, minmax(0, 1fr))' }}
    >
      <span />
      {Array.from({ length: 31 }, (_, i) => (
        <span key={i} className="text-center leading-none" aria-hidden>
          {[1, 5, 10, 15, 20, 25, 30].includes(i + 1) ? i + 1 : ''}
        </span>
      ))}
      {MONTH_LETTERS.map((m, mi) => {
        const n = getDaysInMonth(new Date(year, mi, 1))
        return [
          <span key={`l${mi}`} className="self-center text-[11px] leading-none" aria-hidden>
            {m}
          </span>,
          ...Array.from({ length: 31 }, (_, di) => {
            if (di >= n) return <span key={`${mi}-${di}`} />
            const date = `${year}-${String(mi + 1).padStart(2, '0')}-${String(di + 1).padStart(2, '0')}`
            const log = days[date]
            const future = date > today
            const mood = log?.mood
            const label = `${fmtDay(date, 'EEE d MMM')}: ${mood ? moodLabel(mood) : future ? 'Still to come' : 'Not logged'}${log?.note ? `. ${log.note}` : ''}`
            return (
              <button
                key={`${mi}-${di}`}
                type="button"
                title={label}
                aria-label={label}
                disabled={future}
                onClick={() => onPick(date)}
                className={clsx(
                  'aspect-square w-full rounded-[3px] transition hover:scale-125 disabled:hover:scale-100',
                  !mood && (future ? 'border border-dashed border-line' : 'border border-line bg-wash'),
                  date === today && 'ring-2 ring-accent ring-offset-1 ring-offset-[color:var(--panel-solid)]',
                )}
                style={mood ? { background: `var(--mood-${mood})` } : undefined}
              />
            )
          }),
        ]
      })}
    </div>
  )
}

/* ───────── medals for "days without" ───────── */
const METALS: [string, string][] = [
  ['#c98a55', '#f0bf8f'],
  ['#c98a55', '#f0bf8f'],
  ['#c98a55', '#f0bf8f'],
  ['#9aa6b8', '#eef2f7'],
  ['#9aa6b8', '#eef2f7'],
  ['#d9a52c', '#ffe590'],
  ['#d9a52c', '#ffe590'],
  ['#4bbccf', '#c9f6ff'],
  ['#4bbccf', '#c9f6ff'],
]
export function Medal({ tier, size = 46, id }: { tier: number; size?: number; id: string }) {
  const [dark, light] = tier >= 0 ? METALS[tier] : ['var(--line-2)', 'var(--line)']
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 48 56" aria-hidden className="shrink-0">
      <defs>
        <linearGradient id={`metal-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
      </defs>
      <path d="M14 2 L22 2 L26 18 L18 22 Z" fill={tier >= 0 ? 'var(--c1)' : 'var(--line)'} />
      <path d="M34 2 L26 2 L22 18 L30 22 Z" fill={tier >= 0 ? 'var(--c8)' : 'var(--line)'} />
      <circle cx="24" cy="35" r="17" fill={`url(#metal-${id})`} stroke={dark} strokeWidth="1.5" />
      <circle cx="24" cy="35" r="11.5" fill="none" stroke="#fff" strokeOpacity={tier >= 0 ? 0.55 : 0.2} strokeWidth="1.2" />
      {tier >= 0 && (
        <path
          d="M24 27.5 l2.3 4.7 5.2.8-3.8 3.6.9 5.1-4.6-2.4-4.6 2.4.9-5.1-3.8-3.6 5.2-.8z"
          fill="#fff"
          opacity={0.9}
        />
      )}
    </svg>
  )
}

/* ───────── Ask Tally orb ───────── */
export function Orb({ thinking, size = 46 }: { thinking?: boolean; size?: number }) {
  return (
    <div
      aria-hidden
      className={clsx('shrink-0 rounded-full', thinking && 'orb-thinking')}
      style={{
        width: size,
        height: size,
        background:
          'radial-gradient(circle at 34% 30%, #ffffff 0%, color-mix(in oklab, var(--accent) 55%, white) 16%, var(--accent) 44%, color-mix(in oklab, var(--accent) 45%, var(--c7)) 78%)',
        boxShadow: '0 0 34px -2px color-mix(in oklab, var(--accent) 65%, transparent), inset 0 -6px 14px rgb(0 0 0 / .18)',
      }}
    />
  )
}

/* ───────── the year as weeks ───────── */
export function WeekStrip({ week, weeks }: { week: number; weeks: number }) {
  return (
    <div className="flex gap-[3px]" role="img" aria-label={`Week ${week} of ${weeks}`}>
      {Array.from({ length: weeks }, (_, i) => {
        const n = i + 1
        return (
          <span
            key={n}
            className={clsx('h-7 min-w-0 flex-1 rounded-[4px]', n === week && 'ring-2 ring-accent ring-offset-2 ring-offset-[color:var(--panel-solid)]')}
            style={{ background: n < week ? 'var(--accent)' : n === week ? 'color-mix(in oklab, var(--accent) 55%, transparent)' : 'var(--line)', opacity: n < week ? 0.85 : 1 }}
          />
        )
      })}
    </div>
  )
}
