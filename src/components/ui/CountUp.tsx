import { animate } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useApp } from '../../core/store'

/** Counts from the previous value to `value`. Jumps straight there with reduced motion. */
export function CountUp({ value, format = (n: number) => String(Math.round(n)), duration = 0.9 }: { value: number; format?: (n: number) => string; duration?: number }) {
  const reduce = useApp((s) => s.settings.reduceMotion) || (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const [shown, setShown] = useState(reduce ? value : 0)
  const from = useRef(reduce ? value : 0)
  useEffect(() => {
    if (reduce) { setShown(value); from.current = value; return }
    const c = animate(from.current, value, { duration, ease: [0.2, 0.8, 0.2, 1], onUpdate: (v) => { from.current = v; setShown(v) } })
    return () => c.stop()
  }, [value, reduce, duration])
  return <>{format(shown)}</>
}
