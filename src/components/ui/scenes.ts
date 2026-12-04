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
  blobs: [string, string, string]
}

export const SCENES: Record<string, Scene> = {
  welcome: { id: 'welcome', accent: '#c8f26b', accent2: '#ffd6a0', ink: '#2f6b1f', ink2: '#1f7a62', tint: '#ece6d8', blobs: ['#6a3f8a', '#e8a06a', '#14102a'] },
  steps: { id: 'steps', accent: '#c8f26b', accent2: '#8de3c0', ink: '#2f6b1f', ink2: '#1f7a62', tint: '#cddfc6', blobs: ['#3c6e4a', '#a8d86a', '#1d3b3a'] },
  burn: { id: 'burn', accent: '#ff7a4d', accent2: '#ffb347', ink: '#b23a12', ink2: '#a35a00', tint: '#f1d8cc', blobs: ['#c4421f', '#ff9a5a', '#5a1d2b'] },
  food: { id: 'food', accent: '#f4c76a', accent2: '#ff8a5c', ink: '#8a5a0b', ink2: '#b3441f', tint: '#ece6d8', blobs: ['#b5651d', '#e8b04a', '#3a2a1a'] },
  water: { id: 'water', accent: '#6fd0ff', accent2: '#9be7ff', ink: '#0b5fa8', ink2: '#0a7f9c', tint: '#cfdeee', blobs: ['#1b4f9c', '#4fb7ee', '#0b1f4a'] },
  supps: { id: 'supps', accent: '#ff7ac8', accent2: '#b49bff', ink: '#8f1a5f', ink2: '#5b3fb0', tint: '#e3c9de', blobs: ['#c0268a', '#7a4ad8', '#2a1040'] },
  sleep: { id: 'sleep', accent: '#b6a2ff', accent2: '#ffd6a0', ink: '#4a35b0', ink2: '#7a3fa0', tint: '#d4cdea', blobs: ['#3a2a8c', '#8a4fc8', '#10102e'] },
  activity: { id: 'activity', accent: '#e8f56b', accent2: '#7ee081', ink: '#5a6a0a', ink2: '#2a7a3a', tint: '#e1e5bf', blobs: ['#5a7a1a', '#d7e85a', '#1c2a12'] },
  body: { id: 'body', accent: '#6fd0ff', accent2: '#ff9bb0', ink: '#0b6a85', ink2: '#b03a62', tint: '#cfe2e4', blobs: ['#1f6f86', '#6fc7d8', '#0c2a35'] },
  profile: { id: 'profile', accent: '#ffd24a', accent2: '#ffb347', ink: '#8a5a00', ink2: '#b3441f', tint: '#ece6d8', blobs: ['#8a5a1c', '#e8b04a', '#2a1c10'] },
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
  return SCENES.steps
}
