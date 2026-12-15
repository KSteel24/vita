import { describe, expect, it } from 'vitest'
import { missingGlyphs } from '../components/ui/Studio'
import { QUOTES } from '../features/steps/Home'

describe('dot-matrix quotes', () => {
  it('has a glyph for every character of every quote', () => {
    for (const q of QUOTES) expect(missingGlyphs(q), q).toEqual([])
  })
  it('reports unsupported characters', () => { expect(missingGlyphs('Hallo @')).toEqual(['@']) })
})
