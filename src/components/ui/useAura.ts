import { animate } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { mixAura } from '../../core/color'
import { useApp } from '../../core/store'
import type { Aura } from './scenes'

const DURATION = 0.8

/** The aura colours of the active scene, tweened in OKLCH on every scene change. Everything that must match the aura (backdrop, status bar strip, glass tint) reads this one value. */
export function useAura(target: Aura): Aura {
  const reduce = useApp((s) => s.settings.reduceMotion) || (typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const [aura, setAura] = useState(target)
  const live = useRef(target) // where the colours are right now, so a fade interrupted half way restarts from there
  useEffect(() => {
    const from = live.current
    if (reduce || from === target) { live.current = target; setAura(target); return }
    const c = animate(0, 1, { duration: DURATION, ease: [0.22, 1, 0.36, 1], onUpdate: (t) => { live.current = mixAura(from, target, t); setAura(live.current) }, onComplete: () => { live.current = target; setAura(target) } })
    return () => c.stop()
  }, [target, reduce])
  return aura
}
