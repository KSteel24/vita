const root = document.documentElement
const probe = document.createElement('div')
probe.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'
document.body.appendChild(probe)
const fixedBox = document.createElement('div')
fixedBox.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none'
document.body.appendChild(fixedBox)
function show() {
  const cs = getComputedStyle(probe)
  const vv = window.visualViewport
  const f = fixedBox.getBoundingClientRect()
  const lines = [
    `Variante: ${root.className || '-'}`,
    `standalone: ${navigator.standalone} / display-mode: ${matchMedia('(display-mode: standalone)').matches}`,
    `screen: ${screen.width}x${screen.height}`,
    `innerWidth x innerHeight: ${innerWidth}x${innerHeight}`,
    `html clientHeight: ${root.clientHeight}`,
    `visualViewport: ${vv ? `${vv.width}x${vv.height} offsetTop ${vv.offsetTop}` : 'n/a'}`,
    `fixed inset:0 Box: top ${f.top} bottom ${f.bottom} höhe ${f.height}`,
    `Safe Area oben/unten: ${cs.paddingTop} / ${cs.paddingBottom}`,
    `Lücke Bildschirm - innerHeight: ${screen.height - innerHeight}`,
  ]
  document.getElementById('out').textContent = lines.join('\n')
}
function set(v) { root.className = v; localStorage.setItem('diag', v); show() }
document.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => set(b.dataset.v)))
addEventListener('resize', show)
set(localStorage.getItem('diag') || 'a')
