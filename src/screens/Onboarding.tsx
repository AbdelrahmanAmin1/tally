import { useState } from 'react'
import { SkyBand } from '../components/illustrations'
import { Button, Field, Panel, Select, TextInput } from '../components/ui'
import { CURRENCIES, moneySymbol } from '../lib/format'
import { useNow } from '../lib/hooks'
import { Logo } from '../shell/Shell'
import { useStore } from '../store/useStore'

export default function Onboarding() {
  const s = useStore()
  const now = useNow(30_000)
  const [name, setName] = useState('')
  const [currency, setCurrency] = useState(s.profile.currency)
  return (
    <div className="min-h-dvh px-3.5 pb-5 pt-[calc(20px+env(safe-area-inset-top))] sm:pb-12 sm:pt-[calc(48px+env(safe-area-inset-top))]">
      <div className="app-bg" aria-hidden />
      <div className="mx-auto max-w-[560px]">
        <SkyBand now={now} latitude={s.profile.latitude}>
          <div className="flex min-h-[270px] flex-col justify-between gap-8 p-6 sm:min-h-[300px] sm:p-7">
            <div className="flex items-center gap-2.5">
              <Logo />
              <span className="display text-[30px]">Tally</span>
            </div>
            <div>
              <h1 className="display text-[48px] sm:text-[60px]">Your whole life, counted.</h1>
              <p className="mt-3 max-w-[26rem] text-[15px] leading-snug text-white/90">
                Health, money, goals, mood and time in one place that does the maths for you.
              </p>
            </div>
          </div>
        </SkyBand>
        <Panel className="mt-3.5">
          <div className="space-y-4">
            <Field label="What should Tally call you?">
              <TextInput autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Your first name" autoComplete="given-name" />
            </Field>
            <Field label="Your currency">
              <Select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c === moneySymbol(c) ? c : `${c} (${moneySymbol(c)})`}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="mt-6 grid gap-2 sm:grid-cols-2">
            <Button variant="accent" size="lg" onClick={() => s.finishOnboarding(name, currency, true)}>
              Explore with sample data
            </Button>
            <Button size="lg" onClick={() => s.finishOnboarding(name, currency, false)}>
              Start fresh
            </Button>
          </div>
          <p className="mt-4 text-[12.5px] leading-snug text-ink-3">
            Everything stays in this browser on your device. No account needed. You can clear the sample data any time from Me.
          </p>
        </Panel>
      </div>
    </div>
  )
}
