import { haptic } from './haptics'
import { iconPixels, pixelRain } from './pixelRain'

/**
 * Gemeinsames Prinzip aller Modi: Das aktive Symbol im Rad löst sich in Pixel auf, die Aktion wird ausgeführt
 * und die Pixel setzen sich zum neuen Stand zusammen. Die Aktion passiert in jedem Fall genau einmal,
 * auch wenn die Animation scheitert oder reduzierte Bewegung aktiv ist.
 */
export async function dissolve(icon: Element, change: () => unknown, reduced: boolean, wait = 1600): Promise<void> {
  let fired = false
  const once = () => { if (fired) return; fired = true; void change() }
  if (reduced || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { once(); return }
  const safety = setTimeout(once, 1500)
  try {
    const px = await iconPixels(icon)
    haptic([8, 30, 8, 30, 8, 30, 8])
    if (px.length) pixelRain(px, once, wait); else once()
  } catch { once() }
  void safety
}
