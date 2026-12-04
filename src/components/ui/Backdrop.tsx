import { AnimatePresence, m } from 'framer-motion'
import { memo } from 'react'
import type { Scene } from './scenes'
import { useReduced } from './Studio'

/** Every picture is scaled so its ring is exactly this wide, so all areas look the same size. */
export const RING_D = 330
const FADE = 'linear-gradient(to right, transparent, #000 14%, #000 86%, transparent), linear-gradient(to bottom, transparent, #000 14%, #000 86%, transparent)'
const FEATHER = { WebkitMaskImage: FADE, maskImage: FADE, WebkitMaskComposite: 'source-in', maskComposite: 'intersect' } as React.CSSProperties

const spot = (c: string) => `radial-gradient(closest-side, ${c}, transparent)`

/** Black stage with three soft, slowly drifting light fields. Cheap to paint: gradients only. */
export const Backdrop = memo(function Backdrop({ scene }: { scene: Scene }) {
  const reduced = useReduced()
  const [a, b, c] = scene.blobs
  const pastel = !!scene.light && !scene.bg
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: pastel ? scene.card : '#0b0b0d', transition: 'background .8s' }} aria-hidden="true">
      <AnimatePresence initial={false}>
        <m.div key={scene.id} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
          {scene.bg && !scene.fit && <div className="absolute inset-0" style={{ transform: 'translate3d(0, calc(var(--scroll, 0) * -1px), 0)' }}><img src={scene.bg} alt="" decoding="async" className="absolute inset-0 h-full w-full object-cover" /></div>}
          {scene.bg && scene.fit && (() => {
            const f = scene.fit
            const k = RING_D / (2 * f.r)
            return (
              <>
                <div className="absolute inset-0" style={{ background: `linear-gradient(${f.top}, ${f.bottom})` }} />
                <div className="absolute inset-0" style={{ transform: 'translate3d(0, calc(var(--scroll, 0) * -1px), 0)', willChange: 'transform' }}>
                  <m.img src={scene.bg} alt="" decoding="async" className="absolute max-w-none"
                    style={{ width: f.w * k, height: f.h * k, left: `calc(50% - ${f.cx * f.w * k}px)`, top: `calc(50% - ${f.cy * f.h * k}px)`, transformOrigin: `${f.cx * 100}% ${f.cy * 100}%`, ...FEATHER }}
                    animate={reduced ? undefined : { scale: [1, 1.045, 1], rotate: [0, 1.2, 0] }} transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }} />
                  {!reduced && <m.div className="pointer-events-none absolute rounded-full" style={{ width: 460, height: 460, left: 'calc(50% - 230px)', top: 'calc(50% - 230px)', mixBlendMode: 'screen', background: `radial-gradient(closest-side, ${scene.hot}88, transparent)` }}
                    animate={{ opacity: [0, 0.55, 0], scale: [0.85, 1.08, 0.85] }} transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }} />}
                </div>
              </>
            )
          })()}
          {pastel && <div className="absolute inset-0" style={{ background: `radial-gradient(120% 70% at 85% 8%, rgba(255,255,255,.55), transparent 60%), radial-gradient(110% 60% at 10% 100%, ${scene.hot}55, transparent 65%)` }} />}
          {!scene.bg && <><div className="spot spot-a" style={{ background: spot(a), opacity: pastel ? 0.18 : undefined }} />
          <div className="spot spot-b" style={{ background: spot(b), opacity: pastel ? 0.2 : undefined }} />
          <div className="spot spot-c" style={{ background: spot(c), opacity: pastel ? 0.2 : undefined }} /></>}
        </m.div>
      </AnimatePresence>
      <div className="grain" />
    </div>
  )
})
