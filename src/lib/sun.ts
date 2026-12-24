import { differenceInCalendarDays, startOfYear } from 'date-fns'

const rad = Math.PI / 180

/**
 * Approximate sunrise and sunset (minutes after local midnight) from latitude and date.
 * Solar noon is taken as 12:00 — good to within ~20 minutes for most places, which is
 * plenty for drawing the sky.
 */
export function sunTimes(date: Date, latitude: number) {
  const doy = differenceInCalendarDays(date, startOfYear(date)) + 1
  const decl = 23.44 * Math.sin(rad * (360 / 365) * (doy - 81))
  const x = -Math.tan(latitude * rad) * Math.tan(decl * rad)
  const omega = Math.acos(Math.min(1, Math.max(-1, x))) / rad // degrees
  const daylight = Math.max(60, Math.min(1380, (2 * omega * 60) / 15)) // minutes, clamped
  const noon = 12 * 60
  return { sunrise: noon - daylight / 2, sunset: noon + daylight / 2, noon, daylight }
}

type RGB = [number, number, number]
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB
const toHex = (c: RGB) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

interface SkyStop {
  t: number
  top: string
  mid: string
  low: string
  stars: number // 0–1 star visibility
}

const NIGHT = { top: '#070b22', mid: '#111a3e', low: '#252a57', stars: 1 }

function stops(sunrise: number, sunset: number, noon: number): SkyStop[] {
  const s: SkyStop[] = [
    { t: 0, ...NIGHT },
    { t: sunrise - 95, ...NIGHT },
    { t: sunrise - 30, top: '#1d2559', mid: '#5d4f8c', low: '#ef9a7d', stars: 0.45 },
    { t: sunrise + 35, top: '#3f6fc4', mid: '#93b7e6', low: '#ffd3a6', stars: 0 },
    { t: noon, top: '#2f7bd6', mid: '#6caee9', low: '#bfe0f8', stars: 0 },
    { t: sunset - 70, top: '#3f62ad', mid: '#d79a7f', low: '#ffc577', stars: 0 },
    { t: sunset, top: '#31346f', mid: '#b85f86', low: '#ff9261', stars: 0.1 },
    { t: sunset + 45, top: '#151a45', mid: '#3e3572', low: '#7b5285', stars: 0.6 },
    { t: sunset + 100, ...NIGHT },
    { t: 1440, ...NIGHT },
  ]
  // keep times increasing even at extreme latitudes
  for (let i = 1; i < s.length; i++) if (s[i].t <= s[i - 1].t) s[i].t = s[i - 1].t + 1
  return s
}

export interface Sky {
  top: string
  mid: string
  low: string
  stars: number
  isDay: boolean
  /** 0–1 across the arc: the sun by day, the moon by night */
  arc: number
  sunrise: number
  sunset: number
}

export function skyAt(now: Date, latitude: number): Sky {
  const { sunrise, sunset, noon } = sunTimes(now, latitude)
  const m = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60
  const list = stops(sunrise, sunset, noon)
  let i = list.findIndex((st) => st.t > m)
  if (i <= 0) i = list.length - 1
  const a = list[i - 1]
  const b = list[i]
  const t = (m - a.t) / Math.max(1, b.t - a.t)
  const isDay = m >= sunrise && m <= sunset
  const nightLen = 1440 - (sunset - sunrise)
  const arc = isDay ? (m - sunrise) / (sunset - sunrise) : (((m - sunset + 1440) % 1440) / nightLen)
  return {
    top: toHex(mix(hex(a.top), hex(b.top), t)),
    mid: toHex(mix(hex(a.mid), hex(b.mid), t)),
    low: toHex(mix(hex(a.low), hex(b.low), t)),
    stars: a.stars + (b.stars - a.stars) * t,
    isDay,
    arc: Math.min(1, Math.max(0, arc)),
    sunrise,
    sunset,
  }
}

export function greetingFor(now: Date) {
  const h = now.getHours()
  if (h < 5) return 'Good night'
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  if (h < 22) return 'Good evening'
  return 'Good night'
}
