import { useEffect } from 'react'

/**
 * Full-bleed canvas: html carries a vertical gradient (aura top colour -> aura edge colour) via two CSS variables, so every pixel the web view
 * owns, including the strips iOS reserves behind the status bar and the home indicator, is aura-coloured and never white.
 * There is deliberately no <meta name="theme-color">. Colours arrive already tweened (see useAura).
 */
export function useCanvasColors(top: string, bottom: string) {
  useEffect(() => {
    const s = document.documentElement.style
    s.setProperty('--canvas-top', top)
    s.setProperty('--canvas-bottom', bottom)
  }, [top, bottom])
}
