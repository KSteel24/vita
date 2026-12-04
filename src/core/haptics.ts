import { useApp } from './store'

let sw: HTMLLabelElement | null = null

/** iOS has no Vibration API. A hidden `switch` checkbox gives the system tick when its label is clicked (iOS 17.4+). */
function iosTick() {
  if (typeof document === 'undefined') return
  if (!sw || !sw.isConnected) {
    sw = document.createElement('label')
    sw.setAttribute('aria-hidden', 'true')
    sw.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none'
    const input = document.createElement('input')
    input.type = 'checkbox'
    input.setAttribute('switch', '')
    input.tabIndex = -1
    sw.appendChild(input)
    document.body.appendChild(sw)
  }
  sw.click()
}

/** Short haptic tick: vibration on Android, system tick on iOS. A number is one tick, an array is a pattern (vibrate, pause, vibrate, ...). */
export function haptic(ms: number | number[] = 10) {
  if (!useApp.getState().settings.haptics) return
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) { navigator.vibrate(ms); return }
  const pattern = Array.isArray(ms) ? ms : [ms]
  let t = 0
  pattern.forEach((d, i) => {
    if (i % 2 === 0) { if (t === 0) iosTick(); else setTimeout(iosTick, t) }
    t += d
  })
}
