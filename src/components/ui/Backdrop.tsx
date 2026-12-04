import { AnimatePresence, m } from 'framer-motion'
import { memo } from 'react'
import type { Scene } from './scenes'

const spot = (c: string) => `radial-gradient(closest-side, ${c}, transparent)`

/** Black stage with three soft, slowly drifting light fields. Cheap to paint: gradients only. */
export const Backdrop = memo(function Backdrop({ scene }: { scene: Scene }) {
  const [a, b, c] = scene.blobs
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: '#0b0b0d' }} aria-hidden="true">
      <AnimatePresence initial={false}>
        <m.div key={scene.id} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
          <div className="spot spot-a" style={{ background: spot(a) }} />
          <div className="spot spot-b" style={{ background: spot(b) }} />
          <div className="spot spot-c" style={{ background: spot(c) }} />
        </m.div>
      </AnimatePresence>
      <div className="grain" />
    </div>
  )
})
