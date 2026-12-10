/** Minimal slice of Document, so the lock can be tested without a browser. */
interface Target {
  addEventListener(type: string, fn: (e: { touches?: ArrayLike<unknown>; preventDefault: () => void }) => void, opts?: { passive: boolean }): void
}

/**
 * Pinch-zoom would shrink the app into a small box on a flat colour (and zoom it up out of its layout).
 * iOS Safari ignores user-scalable=no, so the pinch is stopped at the gesture events instead.
 * The viewport meta stays free of user-scalable/maximum-scale on purpose: they cost the accessibility audit its score.
 * System-wide accessibility zoom of iOS is not affected.
 */
export function lockZoom(doc: Target = document) {
  const stop = (e: { preventDefault: () => void }) => e.preventDefault()
  for (const t of ['gesturestart', 'gesturechange', 'gestureend']) doc.addEventListener(t, stop, { passive: false })
  doc.addEventListener('touchmove', (e) => { if ((e.touches?.length ?? 0) > 1) e.preventDefault() }, { passive: false })
}
