import { useEffect, useRef, useState } from 'react'
import { useStore } from '../store/useStore'

/** Re-render every `ms` with the current time. */
export function useNow(ms = 30_000, enabled = true) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    if (!enabled) return
    setNow(new Date())
    const id = window.setInterval(() => setNow(new Date()), ms)
    return () => window.clearInterval(id)
  }, [ms, enabled])
  return now
}

export const ROUTES = ['today', 'health', 'money', 'goals', 'mind', 'me'] as const
export type Route = (typeof ROUTES)[number]

function readRoute(): Route {
  const h = window.location.hash.replace(/^#\/?/, '') as Route
  return ROUTES.includes(h) ? h : 'today'
}

export function useRoute(): [Route, (r: Route) => void] {
  const [route, setRoute] = useState<Route>(readRoute)
  useEffect(() => {
    const on = () => setRoute(readRoute())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const go = (r: Route) => {
    if (r !== route) window.location.hash = `/${r}`
    window.scrollTo({ top: 0 })
  }
  return [route, go]
}

export function useMediaQuery(q: string) {
  const [match, setMatch] = useState(() => (typeof window !== 'undefined' ? window.matchMedia(q).matches : false))
  useEffect(() => {
    const mq = window.matchMedia(q)
    const on = () => setMatch(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [q])
  return match
}

/** Puts the chosen theme and light/dark mode on <html>. */
export function useApplyTheme() {
  const { theme, mode } = useStore((s) => s.settings)
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
  const resolved = mode === 'auto' ? (prefersDark ? 'dark' : 'light') : mode
  useEffect(() => {
    const el = document.documentElement
    el.dataset.theme = theme
    el.dataset.mode = resolved
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', getComputedStyle(el).getPropertyValue('--bg-top').trim() || '#121a38')
  }, [theme, resolved])
  return resolved
}

export function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    ro.observe(el)
    setWidth(el.getBoundingClientRect().width)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}
