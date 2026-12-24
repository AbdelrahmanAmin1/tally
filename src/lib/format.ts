const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const nf1 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })
const compactNf = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

export const num = (n: number) => nf.format(Math.round(n))
export const num1 = (n: number) => nf1.format(n)
export const compact = (n: number) => compactNf.format(n)
export const pct = (x: number) => `${Math.round(x * 100)}%`

const moneyCache = new Map<string, Intl.NumberFormat>()
function moneyFmt(currency: string, digits: number) {
  const key = `${currency}:${digits}`
  let f = moneyCache.get(key)
  if (!f) {
    try {
      f = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
        currencyDisplay: 'narrowSymbol',
        maximumFractionDigits: digits,
        minimumFractionDigits: 0,
      })
    } catch {
      f = new Intl.NumberFormat('en-US', { maximumFractionDigits: digits })
    }
    moneyCache.set(key, f)
  }
  return f
}
/** E£1,234 · $1,234 · €1,234 */
export const money = (n: number, currency: string, digits = 0) => moneyFmt(currency, digits).format(n)

export function moneySymbol(currency: string) {
  const parts = moneyFmt(currency, 0).formatToParts(0)
  return parts.find((p) => p.type === 'currency')?.value ?? currency
}

/** 7h 20m · 45m · 2h */
export function duration(minutes: number) {
  const m = Math.max(0, Math.round(minutes))
  const h = Math.floor(m / 60)
  const r = m % 60
  if (!h) return `${r}m`
  if (!r) return `${h}h`
  return `${h}h ${r}m`
}

export const hours = (h: number) => duration(h * 60)

export const plural = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`

export const litres = (ml: number) => (ml >= 1000 ? `${num1(ml / 1000)} L` : `${num(ml)} ml`)

export const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))

export const CURRENCIES = ['EGP', 'USD', 'EUR', 'GBP', 'SAR', 'AED', 'QAR', 'KWD', 'MAD', 'TRY'] as const

/** Roughly how many units of `currency` one Egyptian pound buys — only used to size demo data. */
export const DEMO_SCALE: Record<string, number> = {
  EGP: 1,
  USD: 1 / 50,
  EUR: 1 / 55,
  GBP: 1 / 64,
  SAR: 1 / 13.3,
  AED: 1 / 13.6,
  QAR: 1 / 13.7,
  KWD: 1 / 160,
  MAD: 1 / 5,
  TRY: 1 / 1.3,
}
