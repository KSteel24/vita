import { m } from 'framer-motion'
import { memo, useLayoutEffect, useRef, useState } from 'react'
import type { Aura } from './scenes'
import { cancelWhiteVeil } from '../../core/color'
import { useReduced } from './Studio'


// Alpha (hex) over the height, cosine-eased from opaque to clear.
const EASE: [number, string][] = [[0, 'ff'], [10, 'fb'], [20, 'ee'], [30, 'd9'], [40, 'bf'], [50, '9f'], [60, '80'], [70, '60'], [80, '40'], [90, '1f'], [100, '00']]

/** The aura is the whole background: dark core, area colour, saturated edge. It scrolls away with the content. */
export const Backdrop = memo(function Backdrop({ aura: a, ringY }: { aura: Aura; ringY?: number }) {
  const reduced = useReduced()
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
  const CY = Math.round((ringY ?? 0.5) * H)
  const k = H / 874
  const grad = `radial-gradient(ellipse ${Math.round(460)}px ${Math.round(500 * k)}px at 50% ${CY + 60}px, ${a.core} 0%, ${a.c1} 20%, ${a.c2} 38%, ${a.c3} 56%, ${a.c4} 74%, ${a.edge} 100%)`
  const rim = `radial-gradient(ellipse 120% 220px at 50% 60px, ${a.c4}55, transparent 75%), radial-gradient(ellipse 120% 220px at 50% ${CY * 2 - 20}px, ${a.c4}55, transparent 75%)`
  return (
    <div ref={box} className="absolute inset-0 overflow-hidden" style={{ background: a.edge }} aria-hidden="true">
      <div className="absolute inset-0">
          <div className="absolute inset-0" style={{ transform: 'translate3d(0, calc(var(--scroll, 0) * -1px), 0)', willChange: 'transform' }}>
            <m.div className="absolute" style={{ left: -60, right: -60, top: -60, height: CY + 500 * k + 180, filter: 'blur(14px)', willChange: 'transform', background: grad, transformOrigin: `50% ${CY + 60}px` }}
              animate={reduced ? undefined : { scale: [1, 1.045, 1] }} transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }} />
            <div className="absolute inset-x-0 top-0" style={{ height: CY * 2 + 280, background: rim }} />
          </div>
          {/* Top edge: iOS paints the strip behind the status bar flat, in the colour of the page's top row. So the aura starts in its own c2 and
              melts away on an eased curve (zero slope at the top), which makes the flat strip read as the first stretch of the gradient, not a bar. */}
          <div className="absolute inset-x-0" style={{ top: -4, height: 'calc(var(--sat) + 304px)', background: `linear-gradient(${a.c2} 0, ${a.c2} calc(var(--sat) + 4px), ${EASE.map(([p, al]) => `${a.c2}${al} calc(var(--sat) + 4px + ${p * 3}px)`).join(', ')})` }} />
          {/* Bottom edge, mirror of the top: the last row is exactly c2, the colour of html, so the strip behind the home indicator is not a seam. */}
          <div className="absolute inset-x-0" style={{ bottom: -4, height: 'calc(var(--sab) + 220px)', background: `linear-gradient(0deg, ${EASE.map(([p, al]) => `${a.c2}${al} ${p}%`).join(', ')})` }} />
      </div>
      {/* iOS draws a 10% white hairline on the last device row of the status strip (measured on device). This row is pre-darkened so that the veil lands exactly on c2. Only the bottom third of a CSS pixel (one device row at 3x) carries the colour. */}
      <div className="absolute inset-x-0" style={{ top: 'calc(var(--sat) - 1px)', height: 1, background: `linear-gradient(180deg, transparent 0, transparent 66%, ${cancelWhiteVeil(a.c2, 0.1)} 66%, ${cancelWhiteVeil(a.c2, 0.1)} 100%)` }} />
      <div className="grain" />
    </div>
  )
})
