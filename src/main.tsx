import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import type { Mode, NavStyle, ThemeId } from './store/types'
import { useStore } from './store/useStore'

// Handy links: ?demo=Luna opens a fresh install with sample data,
// ?theme=aurora&mode=light&nav=dock picks the look.
const params = new URLSearchParams(window.location.search)
const store = useStore.getState()
if (params.has('demo') && !store.onboarded) {
  store.finishOnboarding(params.get('demo') || '', store.profile.currency, true)
}
const theme = params.get('theme') as ThemeId | null
const mode = params.get('mode') as Mode | null
const nav = params.get('nav') as NavStyle | null
if (theme || mode || nav) {
  useStore.getState().setSettings({
    ...(theme ? { theme } : {}),
    ...(mode ? { mode } : {}),
    ...(nav ? { nav } : {}),
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (!__SINGLE_FILE__ && import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* offline support is optional */
    })
  })
}
