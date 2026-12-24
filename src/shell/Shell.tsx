import clsx from 'clsx'
import { Brain, CircleUser, HeartPulse, Mountain, PanelLeftClose, PanelLeftOpen, Sun, Timer, Wallet } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { type ReactNode, useEffect } from 'react'
import { Toaster } from '../components/ui'
import type { Route } from '../lib/hooks'
import { useMediaQuery, useNow } from '../lib/hooks'
import { Sheets } from '../screens/sheets'
import { getTimerLeft, useStore, useUI } from '../store/useStore'

export const NAV: { id: Route; label: string; Icon: typeof Sun }[] = [
  { id: 'today', label: 'Today', Icon: Sun },
  { id: 'health', label: 'Health', Icon: HeartPulse },
  { id: 'money', label: 'Money', Icon: Wallet },
  { id: 'goals', label: 'Goals', Icon: Mountain },
  { id: 'mind', label: 'Mind', Icon: Brain },
  { id: 'me', label: 'Me', Icon: CircleUser },
]

/** Tally marks: four strokes and a fifth across them. */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0">
      <rect width="32" height="32" rx="9.5" fill="var(--accent)" />
      <g stroke="var(--on-accent)" strokeWidth="2.4" strokeLinecap="round">
        <line x1="9.5" y1="9" x2="9.5" y2="23" />
        <line x1="14" y1="9" x2="14" y2="23" />
        <line x1="18.5" y1="9" x2="18.5" y2="23" />
        <line x1="23" y1="9" x2="23" y2="23" />
        <line x1="6.5" y1="20.5" x2="26" y2="11.5" />
      </g>
    </svg>
  )
}

function TimerChip({ compact }: { compact?: boolean }) {
  const timer = useStore((s) => s.timer)
  const now = useNow(1000, !!timer)
  if (!timer) return null
  const left = Math.max(0, getTimerLeft(timer))
  void now
  const mm = String(Math.floor(left / 60000)).padStart(2, '0')
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, '0')
  return (
    <a
      href="#mind"
      className={clsx('well flex items-center gap-2 rounded-2xl px-3 py-2 text-[13px] text-ink', compact && 'justify-center px-0')}
      title="Focus timer"
    >
      <Timer size={16} className="text-accent-text" />
      {!compact && <span>{timer.pausedLeft != null ? 'Paused' : 'Focusing'}</span>}
      <span className="num ml-auto font-semibold">
        {mm}:{ss}
      </span>
    </a>
  )
}

function Sidebar({ route, go }: { route: Route; go: (r: Route) => void }) {
  const collapsed = useStore((s) => s.settings.collapsed)
  const setSettings = useStore((s) => s.setSettings)
  return (
    <aside className={clsx('fixed inset-y-0 left-0 z-30 p-3 transition-[width]', collapsed ? 'w-[92px]' : 'w-[256px]')}>
      <div className="panel flex h-full flex-col rounded-[26px] p-3">
        <div className={clsx('flex items-center gap-2.5 px-2 pb-2 pt-1.5', collapsed && 'justify-center px-0')}>
          <Logo />
          {!collapsed && <span className="display text-[30px] text-ink">Tally</span>}
        </div>
        <nav aria-label="Main" className="mt-5 flex flex-col gap-1">
          {NAV.map((n) => {
            const on = route === n.id
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => go(n.id)}
                aria-current={on ? 'page' : undefined}
                title={collapsed ? n.label : undefined}
                className={clsx(
                  'relative flex h-11 items-center gap-3 rounded-2xl px-3 text-[14.5px] transition',
                  on ? 'text-ink' : 'text-ink-2 hover:bg-wash hover:text-ink',
                  collapsed && 'justify-center px-0',
                )}
              >
                {on && (
                  <motion.span
                    layoutId="side-active"
                    className="absolute inset-0 rounded-2xl border border-[color-mix(in_oklab,var(--accent)_32%,transparent)] bg-[color-mix(in_oklab,var(--accent)_15%,transparent)]"
                    transition={{ type: 'spring', damping: 32, stiffness: 420 }}
                  />
                )}
                <n.Icon size={19} className={clsx('relative', on && 'text-accent-text')} />
                {!collapsed && <span className="relative">{n.label}</span>}
              </button>
            )
          })}
        </nav>
        <div className="mt-auto flex flex-col gap-2">
          <TimerChip compact={collapsed} />
          <button
            type="button"
            onClick={() => setSettings({ collapsed: !collapsed })}
            className={clsx('flex h-10 items-center gap-3 rounded-2xl px-3 text-[13.5px] text-ink-2 hover:bg-wash hover:text-ink', collapsed && 'justify-center px-0')}
            aria-label={collapsed ? 'Expand the menu' : 'Collapse the menu'}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            {!collapsed && 'Collapse'}
          </button>
        </div>
      </div>
    </aside>
  )
}

function Dock({ route, go }: { route: Route; go: (r: Route) => void }) {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-[calc(10px+env(safe-area-inset-bottom))]">
      <div
        className="flex w-full max-w-[540px] items-stretch justify-between rounded-[26px] border border-line p-1.5 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.6)] backdrop-blur-2xl"
        style={{ background: 'color-mix(in oklab, var(--panel-solid) 84%, transparent)' }}
      >
        {NAV.map((n) => {
          const on = route === n.id
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => go(n.id)}
              aria-current={on ? 'page' : undefined}
              className={clsx('relative flex h-[54px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[20px] text-[11px] transition', on ? 'text-ink' : 'text-ink-2')}
            >
              {on && (
                <motion.span
                  layoutId="dock-active"
                  className="absolute inset-0 rounded-[20px] bg-[color-mix(in_oklab,var(--accent)_17%,transparent)]"
                  transition={{ type: 'spring', damping: 32, stiffness: 420 }}
                />
              )}
              <n.Icon size={20} className={clsx('relative', on && 'text-accent-text')} />
              <span className="relative leading-none">{n.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

function useTimerWatcher() {
  const timer = useStore((s) => s.timer)
  const finishTimer = useStore((s) => s.finishTimer)
  const showToast = useUI((s) => s.showToast)
  useEffect(() => {
    if (!timer || timer.pausedLeft != null) return
    const check = () => {
      if (getTimerLeft(timer) <= 0) {
        finishTimer()
        showToast('Session done. A new flower is in your garden.')
        try {
          navigator.vibrate?.(180)
        } catch {
          /* ignore */
        }
      }
    }
    check()
    const id = window.setInterval(check, 1000)
    return () => window.clearInterval(id)
  }, [timer, finishTimer, showToast])
}

export function Shell({ route, go, children }: { route: Route; go: (r: Route) => void; children: ReactNode }) {
  const nav = useStore((s) => s.settings.nav)
  const collapsed = useStore((s) => s.settings.collapsed)
  const wide = useMediaQuery('(min-width: 1024px)')
  const sidebar = wide && nav === 'sidebar'
  useTimerWatcher()
  return (
    <>
      <div className="app-bg" aria-hidden />
      {sidebar && <Sidebar route={route} go={go} />}
      <div className={clsx('min-h-dvh transition-[padding]', sidebar && (collapsed ? 'pl-[92px]' : 'pl-[256px]'))}>
        <main className={clsx('mx-auto w-full max-w-[1280px] px-3.5 pt-[calc(14px+env(safe-area-inset-top))] sm:px-6 sm:pt-[calc(24px+env(safe-area-inset-top))] lg:px-8', sidebar ? 'pb-12' : 'pb-32')}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={route} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }}>
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      {!sidebar && <Dock route={route} go={go} />}
      <Sheets />
      <Toaster />
    </>
  )
}
