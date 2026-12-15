import { useEffect } from 'react'

/**
 * iOS paints the strips behind the status bar and the home indicator with ONE flat colour: the background-colour of html (measured on device,
 * variant "html einfarbig" fills both, gradients and fixed layers do not reach them). So html carries the aura's top colour (c2), and the
 * Backdrop fades the first and the last rows of the page into that same colour. No tile, no seam, top and bottom alike.
 * There is deliberately no <meta name="theme-color">. The colour arrives already tweened (see useAura).
 */
export function useCanvasColor(color: string) {
  useEffect(() => {
    document.documentElement.style.setProperty('--canvas', color)
  }, [color])
}
