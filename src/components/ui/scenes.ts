/**
 * Each area of VITA is one colour world: a full-screen aura that runs from a dark core
 * through the area's colour to a saturated edge. accent is the button colour, accent2 the glow.
 */
export interface Aura { core: string; c1: string; c2: string; c3: string; c4: string; edge: string }
export interface Scene {
  id: string
  accent: string
  accent2: string
  aura: Aura
  /** Vertical centre of the aura as a fraction of the screen height. */
  ringY?: number
}

const A = (core: string, c1: string, c2: string, c3: string, c4: string, edge: string): Aura => ({ core, c1, c2, c3, c4, edge })
const mk = (id: string, aura: Aura, ringY = 0.5): Scene => ({ id, accent: '#f6f0e6', accent2: '#ffd60a', aura, ringY })

const HOME = A('#1d0510', '#4f0a1c', '#b3122f', '#e8463a', '#f58f3f', '#ea6f78')
// The home page carries a quote, not a number: no dark core, the colour opens up from the top edge colour instead.
const HOME_OPEN = A('#a8112d', '#ab112e', '#b3122f', '#e8463a', '#f58f3f', '#ea6f78')

export const SCENES: Record<string, Scene> = {
  welcome: mk('welcome', HOME),
  home: mk('home', HOME_OPEN),
  steps: mk('steps', A('#04170a', '#0b4a1e', '#1c8f3f', '#58c845', '#b4e068', '#5fae4c')),
  activity: mk('activity', A('#141a02', '#47570a', '#8fb516', '#cfe030', '#eef27a', '#8aa629')),
  burn: mk('burn', A('#1c0804', '#6e1305', '#d9390e', '#ff8a1f', '#ffc067', '#e8892f')),
  food: mk('food', A('#240810', '#7a1730', '#d63a4a', '#f27a5a', '#f7b79a', '#e0707a')),
  water: mk('water', A('#020a2a', '#0a2a8a', '#1f6bff', '#38c8ff', '#8ee0ff', '#4aa6e8')),
  supps: mk('supps', A('#260620', '#6a0f55', '#c71f8a', '#ee5fb5', '#f6a6d8', '#d96cb4')),
  sleep: mk('sleep', A('#07041f', '#231070', '#5a34d6', '#9a76f5', '#c7b2fa', '#8068e0')),
  body: mk('body', A('#02161a', '#07424c', '#11909f', '#4fd0d0', '#a5ece0', '#3fb1b4')),
  // Content pages (settings, achievements, about) carry no hero number, so their core is a deep amber, not black: glass cards on top stay clean.
  profile: mk('profile', A('#7a4a0a', '#8d570b', '#c98a14', '#f0b83a', '#f7da8a', '#d49a3a')),
}

export function sceneFor(path: string): Scene {
  if (path.startsWith('/stats')) return SCENES.body
  if (path.startsWith('/burn')) return SCENES.burn
  if (path.startsWith('/food')) return SCENES.food
  if (path.startsWith('/water')) return SCENES.water
  if (path.startsWith('/supplements')) return SCENES.supps
  if (path.startsWith('/sleep')) return SCENES.sleep
  if (path.startsWith('/activity')) return SCENES.activity
  if (path.startsWith('/body')) return SCENES.body
  if (path.startsWith('/profile') || path.startsWith('/settings') || path.startsWith('/achievements') || path.startsWith('/about')) return SCENES.profile
  if (path.startsWith('/welcome')) return SCENES.welcome
  if (path === '/' || path === '') return SCENES.home
  return SCENES.steps
}
