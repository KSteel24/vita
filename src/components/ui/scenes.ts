/**
 * Each area of VITA is one colour field on a black stage.
 * accent/accent2: bright, used on the stage. ink/ink2: darker twins for use on the light surface.
 * tint: surface colour of the sheet below the stage. blobs: three soft light sources.
 */
export interface Scene {
  id: string
  accent: string
  accent2: string
  ink: string
  ink2: string
  tint: string
  /** Pastel colour of the main card, glow colour of its aura and the dark core inside it. */
  card: string
  /** Optional full-screen background picture (bundled, local). */
  bg?: string
  /** Picture geometry in source pixels: size, ring centre (fraction) and ring radius, plus edge colours. Omitted: plain cover. */
  fit?: { w: number; h: number; cx: number; cy: number; r: number; top: string; bottom: string }
  /** Vertical centre of the picture's ring as a fraction of the screen height. */
  ringY?: number
  /** Light field: dark ink instead of cream. */
  light?: boolean
  hot: string
  core: string
  blobs: [string, string, string]
}

const bgUrl = (n: string) => `${import.meta.env.BASE_URL}bg/${n}.webp`

export const SCENES: Record<string, Scene> = {
  welcome: { id: 'welcome', fit: { w: 896, h: 1200, cx: 0.497, cy: 0.5, r: 270, top: '#1a1d24', bottom: '#181b22' }, ringY: 0.5, bg: bgUrl('home'), accent: '#c8f26b', accent2: '#ffd6a0', ink: '#2f6b1f', ink2: '#1f7a62', tint: '#ece6d8', card: '#d9cdb8', hot: '#e8a06a', core: '#1a1030', blobs: ['#6a3f8a', '#e8a06a', '#14102a'] },
  steps: { id: 'steps', ringY: 0.5, light: true, accent: '#c8f26b', accent2: '#8de3c0', ink: '#2f6b1f', ink2: '#1f7a62', tint: '#cddfc6', card: '#b9d4a8', hot: '#5fbf3a', core: '#0d2a12', blobs: ['#3c6e4a', '#a8d86a', '#1d3b3a'] },
  burn: { id: 'burn', fit: { w: 704, h: 1520, cx: 0.497, cy: 0.49, r: 315, top: '#5b2d2f', bottom: '#642b2e' }, ringY: 0.5, bg: bgUrl('burn'), accent: '#ff7a4d', accent2: '#ffb347', ink: '#b23a12', ink2: '#a35a00', tint: '#f1d8cc', card: '#f0b8a6', hot: '#ff5a3a', core: '#2a0a08', blobs: ['#c4421f', '#ff9a5a', '#5a1d2b'] },
  food: { id: 'food', fit: { w: 704, h: 1520, cx: 0.497, cy: 0.49, r: 315, top: '#5b2d2f', bottom: '#642b2e' }, ringY: 0.5, bg: bgUrl('burn'), accent: '#f4c76a', accent2: '#ff8a5c', ink: '#8a5a0b', ink2: '#b3441f', tint: '#ece6d8', card: '#eec7a0', hot: '#ff7a2e', core: '#2a0f05', blobs: ['#b5651d', '#e8b04a', '#3a2a1a'] },
  water: { id: 'water', fit: { w: 896, h: 1200, cx: 0.49, cy: 0.5, r: 270, top: '#98bdd3', bottom: '#98bdd3' }, ringY: 0.5, bg: bgUrl('water'), light: true, accent: '#6fd0ff', accent2: '#9be7ff', ink: '#0b5fa8', ink2: '#0a7f9c', tint: '#cfdeee', card: '#aebfe8', hot: '#3a7bff', core: '#06123a', blobs: ['#1b4f9c', '#4fb7ee', '#0b1f4a'] },
  supps: { id: 'supps', fit: { w: 896, h: 1200, cx: 0.5, cy: 0.49, r: 330, top: '#dfb376', bottom: '#dcad71' }, ringY: 0.5, bg: bgUrl('supps'), light: true, accent: '#ff7ac8', accent2: '#b49bff', ink: '#8f1a5f', ink2: '#5b3fb0', tint: '#e3c9de', card: '#d4a9cf', hot: '#ff2f9a', core: '#2a0a22', blobs: ['#c0268a', '#7a4ad8', '#2a1040'] },
  sleep: { id: 'sleep', fit: { w: 704, h: 1520, cx: 0.5, cy: 0.5, r: 285, top: '#0f0a2a', bottom: '#0f0a2a' }, ringY: 0.5, bg: bgUrl('sleep'), accent: '#b6a2ff', accent2: '#ffd6a0', ink: '#4a35b0', ink2: '#7a3fa0', tint: '#d4cdea', card: '#b9aee0', hot: '#7a4cff', core: '#0d0a2e', blobs: ['#3a2a8c', '#8a4fc8', '#10102e'] },
  activity: { id: 'activity', ringY: 0.5, light: true, accent: '#e8f56b', accent2: '#7ee081', ink: '#5a6a0a', ink2: '#2a7a3a', tint: '#e1e5bf', card: '#d8e49a', hot: '#a8d41e', core: '#1a2a05', blobs: ['#5a7a1a', '#d7e85a', '#1c2a12'] },
  body: { id: 'body', accent: '#6fd0ff', accent2: '#ff9bb0', ink: '#0b6a85', ink2: '#b03a62', tint: '#cfe2e4', card: '#a9d0d4', hot: '#1fb5c8', core: '#06222a', blobs: ['#1f6f86', '#6fc7d8', '#0c2a35'] },
  profile: { id: 'profile', bg: bgUrl('profile'), accent: '#ffd24a', accent2: '#ffb347', ink: '#8a5a00', ink2: '#b3441f', tint: '#ece6d8', card: '#e6cfa0', hot: '#f0a020', core: '#2a1c05', blobs: ['#8a5a1c', '#e8b04a', '#2a1c10'] },
}
SCENES.home = { ...SCENES.welcome, id: 'home' }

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
