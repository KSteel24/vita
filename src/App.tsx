import { AnimatePresence, MotionConfig, m } from 'framer-motion'
import { lazy, Suspense, useEffect, useRef } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Backdrop } from './components/ui/Backdrop'
import { NavBar } from './components/ui/NavBar'
import { SCENES, sceneFor } from './components/ui/scenes'
import { Toaster, toast } from './components/ui/Toast'
import { db } from './core/db/db'
import { dayKey } from './core/date'
import { useMode } from './core/theme'
import { useApp } from './core/store'
import { useTodayTicker } from './core/today'
import { useAura } from './components/ui/useAura'
import { useCanvasColor } from './core/statusBar'
import { themeVars } from './core/tokens'
import { useReminders } from './core/notifications/useReminders'
import { Banners } from './features/profile/Banners'
import Home from './features/steps/Home'
import Onboarding from './features/onboarding/Onboarding'

const Steps = lazy(() => import('./features/steps/Steps'))
const Stats = lazy(() => import('./features/stats/Stats'))
const Burn = lazy(() => import('./features/calories/Burn'))
const Food = lazy(() => import('./features/calories/Food'))
const Water = lazy(() => import('./features/water/Water'))
const Supplements = lazy(() => import('./features/supplements/Supplements'))
const Sleep = lazy(() => import('./features/sleep/Sleep'))
const Activity = lazy(() => import('./features/steps/Activity'))
const Body = lazy(() => import('./features/profile/Body'))
const Profile = lazy(() => import('./features/profile/Profile'))
const Settings = lazy(() => import('./features/profile/Settings'))
const Achievements = lazy(() => import('./features/profile/Achievements'))
const About = lazy(() => import('./features/profile/About'))

/**
 * Scrolling content melts away at both ends instead of being cut off by a hard line.
 * Top: the fade is only as long as needed. At rest it ends just above the header (sat + 14px padding), so nothing is dimmed;
 * --par (scroll distance, set on the shell) grows it to 30px more while content moves up under the status bar.
 */
// Standalone iOS paints an opaque strip over the top --sat px of the web view. The scroll fade therefore starts exactly at its lower edge:
// content is invisible there (no hard cut against the strip) and reaches full opacity 14px (more while scrolling) below.
const FADE = 'linear-gradient(transparent 0, transparent var(--sat), #000 calc(var(--sat) + 14px + clamp(0px, calc(var(--par, 0) * 1px), 30px)), #000 calc(100% - 22px), transparent)'

/** Handles manifest shortcuts: ?action=water|meal|sleep */
function useShortcuts(ready: boolean) {
  const nav = useNavigate()
  useEffect(() => {
    if (!ready) return
    const a = new URLSearchParams(window.location.search).get('action')
    if (!a) return
    window.history.replaceState(null, '', window.location.pathname + window.location.hash)
    if (a === 'water') {
      const ml = useApp.getState().settings.glassMl
      void db.water.add({ day: dayKey(), ts: Date.now(), ml }).then(() => toast(`+${ml} ml Wasser eingetragen`))
      nav('/water')
    } else if (a === 'meal') nav('/food?add=1')
    else if (a === 'sleep') nav('/sleep')
  }, [ready, nav])
}

export function App() {
  const loc = useLocation()
  const onboarded = useApp((s) => s.onboarded)
  const scene = onboarded ? sceneFor(loc.pathname) : SCENES.welcome
  const mode = useMode()
  const reduce = useApp((s) => s.settings.reduceMotion)
  const banners = useReminders()
  const mainRef = useRef<HTMLElement>(null)
  useEffect(() => { mainRef.current?.scrollTo({ top: 0 }) }, [loc.pathname])
  const shellRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = mainRef.current
    if (!el) return
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => { shellRef.current?.style.setProperty('--par', String(Math.min(el.scrollTop, 400))); shellRef.current?.style.setProperty('--scroll', String(el.scrollTop)) })
    }
    el.addEventListener('scroll', on, { passive: true })
    return () => { el.removeEventListener('scroll', on); cancelAnimationFrame(raf) }
  }, [])
  useTodayTicker()
  useShortcuts(onboarded)

  const aura = useAura(scene.aura)
  useCanvasColor(aura.c2)

  return (
    <MotionConfig reducedMotion={reduce ? 'always' : 'user'}>
    <div className="fixed inset-0" style={{ background: aura.edge }} data-motion={reduce ? 'reduced' : 'full'}>
      <div ref={shellRef}  className="shell absolute inset-0 overflow-hidden" data-mode={mode} data-page="dark"
        style={{ ...themeVars(aura, scene.accent), '--accent-2': scene.accent2, '--ring-y': scene.ringY ?? 0.5 } as React.CSSProperties}>
        <Backdrop aura={aura} ringY={scene.ringY} />
        <main ref={mainRef} className="scroll absolute inset-x-0 top-0" style={{
          bottom: onboarded ? 'calc(100px + var(--sab))' : 0,
          padding: onboarded ? 'calc(var(--sat) + 14px) var(--gutter) 28px' : 'calc(var(--sat) + 14px) var(--gutter) calc(24px + var(--sab))',
          WebkitMaskImage: onboarded ? FADE : undefined,
          maskImage: onboarded ? FADE : undefined,
        }}>
          {onboarded && <Banners banners={banners} />}
          <AnimatePresence mode="wait" initial={false}>
            <m.div key={loc.pathname} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
              <Suspense fallback={null}>
                <Routes location={loc}>
                  {onboarded ? (
                    <>
                      <Route path="/welcome" element={<Navigate to="/" replace />} />
                      <Route path="/" element={<Home />} />
                      <Route path="/steps" element={<Steps />} />
                      <Route path="/stats" element={<Stats />} />
                      <Route path="/burn" element={<Burn />} />
                      <Route path="/food" element={<Food />} />
                      <Route path="/water" element={<Water />} />
                      <Route path="/supplements" element={<Supplements />} />
                      <Route path="/sleep" element={<Sleep />} />
                      <Route path="/activity" element={<Activity />} />
                      <Route path="/body" element={<Body />} />
                      <Route path="/profile" element={<Profile />} />
                      <Route path="/settings" element={<Settings />} />
                      <Route path="/achievements" element={<Achievements />} />
                      <Route path="/about" element={<About />} />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </>
                  ) : (
                    <>
                      <Route path="/welcome" element={<Onboarding />} />
                      <Route path="*" element={<Navigate to="/welcome" replace />} />
                    </>
                  )}
                </Routes>
              </Suspense>
            </m.div>
          </AnimatePresence>
        </main>
        {onboarded && <NavBar />}
        <div id="overlay" className="dark-scope pointer-events-none absolute inset-0 z-40" />
        <Toaster />
      </div>
    </div>
    </MotionConfig>
  )
}
