import { describe, expect, it } from 'vitest'

import { RIBBON, RIBBON_BOW, ribbonFrame } from '../shared/utils/wedding-ribbon'

/** Every point a path passes through or is pulled toward. */
const points = (d: string) => {
  const n = d.match(/-?\d+(?:\.\d+)?/g)!.map(Number)
  return Array.from({ length: n.length / 2 }, (_, i) => [n[2 * i]!, n[2 * i + 1]!] as const)
}

// A 320px phone, a 390px phone and a desktop (the Details page's real boxes), then extremes.
const SIZES = [
  [284, 927],
  [354, 880],
  [648, 801],
  [648, 2600],
  [1400, 300],
] as const

describe('the ribbon frame', () => {
  it('stays inside its box at any size, so it never adds sideways scroll', () => {
    for (const [width, height] of SIZES) {
      const edges = ribbonFrame(width, height)
      expect(edges).toHaveLength(2)
      for (const [x, y] of edges.flatMap(points)) {
        expect(x).toBeGreaterThanOrEqual(0)
        expect(x).toBeLessThanOrEqual(width)
        expect(y).toBeGreaterThanOrEqual(RIBBON.top - 8)
        expect(y).toBeLessThanOrEqual(height)
      }
    }
  })

  it('keeps the bow above the padding the words start under', () => {
    for (const [x, y] of RIBBON_BOW.flatMap(points)) {
      expect(Math.abs(x)).toBeLessThan(100)
      expect(y).toBeGreaterThanOrEqual(-RIBBON.top)
      expect(y).toBeLessThanOrEqual(RIBBON.tails)
    }
  })

  it('draws the same frame every time for one size', () => {
    expect(ribbonFrame(648, 801)).toEqual(ribbonFrame(648, 801))
  })

  it('draws nothing in a box too small to hold it', () => {
    expect(ribbonFrame(60, 400)).toEqual([])
    expect(ribbonFrame(400, 60)).toEqual([])
  })
})
