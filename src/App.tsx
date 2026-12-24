import { MotionConfig } from 'motion/react'
import { useApplyTheme, useRoute } from './lib/hooks'
import Goals from './screens/Goals'
import Health from './screens/Health'
import Me from './screens/Me'
import Mind from './screens/Mind'
import Money from './screens/Money'
import Onboarding from './screens/Onboarding'
import Today from './screens/Today'
import { Shell } from './shell/Shell'
import { useStore } from './store/useStore'

const SCREENS = { today: Today, health: Health, money: Money, goals: Goals, mind: Mind, me: Me }

export default function App() {
  useApplyTheme()
  const onboarded = useStore((s) => s.onboarded)
  const [route, go] = useRoute()
  const Screen = SCREENS[route]
  return (
    <MotionConfig reducedMotion="user">
      {onboarded ? (
        <Shell route={route} go={go}>
          <Screen />
        </Shell>
      ) : (
        <Onboarding />
      )}
    </MotionConfig>
  )
}
