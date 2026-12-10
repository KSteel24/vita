import { AnimatePresence, m } from 'framer-motion'
import { memo, useLayoutEffect, useRef, useState } from 'react'
import type { Scene } from './scenes'
import { useReduced } from './Studio'


/** The aura is the whole background: dark core, area colour, saturated edge. It scrolls away with the content. */
export const Backdrop = memo(function Backdrop({ scene }: { scene: Scene }) {
  const reduced = useReduced()
  const a = scene.aura
  const box = useRef<HTMLDivElement>(null)
  const [H, setH] = useState(874)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const run = () => setH(el.clientHeight || 874)
    run()
    const ro = new ResizeObserver(run)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // the dark core sits exactly where the page puts its big number: ring fraction of the real screen height
  const CY = Math.round((scene.ringY ?? 0.5) * H)
  const k = H / 874
  const grad = `radial-gradient(ellipse ${Math.round(460)}px ${Math.round(500 * k)}px at 50% ${CY + 60}px, ${a.core} 0%, ${a.c1} 20%, ${a.c2} 38%, ${a.c3} 56%, ${a.c4} 74%, ${a.edge} 100%)`
  const rim = `radial-gradient(ellipse 120% 220px at 50% 60px, ${a.c4}55, transparent 75%), radial-gradient(ellipse 120% 220px at 50% ${CY * 2 - 20}px, ${a.c4}55, transparent 75%)`
  return (
    <div ref={box} className="absolute inset-0 overflow-hidden" style={{ background: a.edge }} aria-hidden="true">
      <AnimatePresence initial={false}>
        <m.div key={scene.id} className="absolute inset-0" style={{ background: a.edge }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
          <div className="absolute inset-0" style={{ transform: 'translate3d(0, calc(var(--scroll, 0) * -1px), 0)', willChange: 'transform' }}>
            <m.div className="absolute" style={{ left: -60, right: -60, top: -60, height: CY + 500 * k + 180, filter: 'blur(14px)', background: grad, transformOrigin: `50% ${CY + 60}px` }}
              animate={reduced ? undefined : { scale: [1, 1.045, 1] }} transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }} />
            <div className="absolute inset-x-0 top-0" style={{ height: CY * 2 + 280, background: rim }} />
          </div>
          {/* Top edge: opaque in the scene's own colour (= the colour iOS paints behind the status bar), then melts into the aura. */}
          <div className="absolute inset-x-0 top-0" style={{ height: 'calc(var(--sat) + 110px)', background: `linear-gradient(${a.c2} 0%, ${a.c2}cc 40%, ${a.c2}55 75%, ${a.c2}00 100%)` }} />
        </m.div>
      </AnimatePresence>
      <div className="grain" />
    </div>
  )
})
