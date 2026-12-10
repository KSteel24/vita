import { useEffect } from 'react'

/**
 * Paints the strip iOS shows behind the status bar with the aura's top colour, on html and body only.
 * There is deliberately no <meta name="theme-color">: iOS paints that tag as a flat tile with its own colour conversion, which showed as an
 * edge against the page. Without it the strip follows the page background and goes through the same pipeline as the page itself.
 * The colour already arrives tweened (see useAura), so this applies it as is, frame by frame.
 */
export function useStatusBarColor(color: string) {
  useEffect(() => {
    document.documentElement.style.backgroundColor = color
    document.body.style.backgroundColor = color
  }, [color])
}
