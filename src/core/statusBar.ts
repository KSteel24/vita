import { useEffect } from 'react'

/**
 * Paints the strip iOS shows behind the status bar. html, body and <meta name="theme-color"> all take the aura's top colour.
 * The colour already arrives tweened (see useAura), so this applies it as is, frame by frame.
 */
export function useStatusBarColor(color: string) {
  useEffect(() => {
    document.documentElement.style.backgroundColor = color
    document.body.style.backgroundColor = color
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color)
  }, [color])
}
