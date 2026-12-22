// The `ribbon` ornament's frame: a loose double-line ribbon around a box of any
// size, tied in a bow at the top centre. Drawn for the box's measured size, so
// the waves are recounted rather than stretched and the bow and corners keep
// their shape at any width or height. Pure, and with no randomness: every
// drawing of one size is the same. DESIGN.md › Motifs.

type Pt = readonly [number, number]

/** Where the frame's line runs inside its box, in px. `.wedding-ribboned`'s padding in wedding.css keeps words clear of it. */
export const RIBBON = {
  /** From the box's sides and foot to the middle of the ribbon: its widest wave and width stay inside. */
  inset: 11,
  /** From the box's top to the top edge of the ribbon, leaving room for the bow's loops. */
  top: 50,
  /** How far the bow's tails hang below the top edge. */
  tails: 40,
  radius: 22,
} as const

/** Half the ribbon's width at its broadest. */
const HALF = 3.3

const smooth = (edge0: number, edge1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

/** A hand's small unsteadiness: fixed, so every render of a frame is the same drawing. */
const wobble = (s: number, seed: number) =>
  0.42 * Math.sin(s / 23 + seed) + 0.28 * Math.sin(s / 57 + seed * 2.1) + 0.16 * Math.sin(s / 9.5 + seed * 3.7)

const fmt = (n: number) => (Math.round(n * 10) / 10).toString()

/** A smooth path through the points (Catmull-Rom as cubic Béziers). */
function curve(points: Pt[]): string {
  if (points.length < 2) return ''
  const p = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))]!
  let d = `M${fmt(points[0]![0])} ${fmt(points[0]![1])}`
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)]
    d += `C${fmt(b[0] + (c[0] - a[0]) / 6)} ${fmt(b[1] + (c[1] - a[1]) / 6)} ${fmt(c[0] - (e[0] - b[0]) / 6)} ${fmt(c[1] - (e[1] - b[1]) / 6)} ${fmt(c[0])} ${fmt(c[1])}`
  }
  return d
}

/** Unit normals (to the left of travel; outward on a clockwise loop) from neighbouring points. */
function normals(points: Pt[]): Pt[] {
  return points.map((_, i) => {
    const a = points[Math.max(0, i - 1)]!
    const b = points[Math.min(points.length - 1, i + 1)]!
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const len = Math.hypot(dx, dy) || 1
    return [dy / len, -dx / len] as const
  })
}

/**
 * The two edges of a ribbon along a centre line, `half[i]` from it on either side.
 * A negative half width is the ribbon turned over: its edges cross there.
 */
function band(centre: Pt[], half: number[], seeds: [number, number], lengths: number[]): [Pt[], Pt[]] {
  const n = normals(centre)
  const edge = (sign: 1 | -1, seed: number) =>
    centre.map(([x, y], i) => {
      const off = sign * half[i]! + wobble(lengths[i]!, seed) * 0.6
      return [x + n[i]![0] * off, y + n[i]![1] * off] as const
    })
  return [edge(1, seeds[0]), edge(-1, seeds[1])]
}

/** Points along a cubic Bézier, every `step` px or so, with their running length. */
function bezier(p0: Pt, p1: Pt, p2: Pt, p3: Pt, step = 3): Pt[] {
  const at = (t: number): Pt => {
    const u = 1 - t
    return [
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ]
  }
  const rough = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) + Math.hypot(p3[0] - p2[0], p3[1] - p2[1])
  const count = Math.max(4, Math.ceil(rough / step))
  return Array.from({ length: count + 1 }, (_, i) => at(i / count))
}

const runningLength = (points: Pt[]) => {
  let s = 0
  return points.map((p, i) => {
    if (i) s += Math.hypot(p[0] - points[i - 1]![0], p[1] - points[i - 1]![1])
    return s
  })
}

/** A loop or tail of the bow: a ribbon along Bézier pieces, gathered thin at the knot. */
function bowPart(pieces: [Pt, Pt, Pt, Pt][], twist: number, seeds: [number, number]): [Pt[], Pt[]] {
  const centre = pieces.flatMap((piece, i) => bezier(...piece).slice(i ? 1 : 0))
  const lengths = runningLength(centre)
  const total = lengths.at(-1)!
  const half = lengths.map((s) => {
    const gathered = 0.3 + 0.7 * smooth(0, 14, s) * (twist ? 1 : smooth(0, 14, total - s))
    return HALF * 0.95 * gathered * Math.cos(Math.PI * twist * (s / total))
  })
  return band(centre, half, seeds, lengths)
}

/** The bow, drawn about its knot at 0,0 with the frame's top edge running through it. */
function drawBow(): string[] {
  const k = 1.3
  const at = (piece: number[][]) => piece.map(([x, y]) => [x! * k, y! * k] as const) as unknown as [Pt, Pt, Pt, Pt]
  const loops = [
    bowPart(
      [
        at([[0, 0], [-9, -22], [-34, -36], [-52, -30]]),
        at([[-52, -30], [-66, -25], [-64, -5], [-49, -2]]),
        at([[-49, -2], [-33, 1], [-14, 2], [0, 0]]),
      ],
      0,
      [1.3, 4.1],
    ),
    bowPart(
      [
        at([[0, 0], [10, -21], [33, -34], [50, -28]]),
        at([[50, -28], [64, -23], [61, -4], [47, -1]]),
        at([[47, -1], [31, 2], [13, 2], [0, 0]]),
      ],
      0,
      [2.7, 0.6],
    ),
  ]
  const tails = [
    bowPart([at([[-1, 2], [-7, 14], [-22, 18], [-34, 29]])], 1, [5.2, 3.3]),
    bowPart([at([[1, 2], [8, 13], [24, 19], [37, 27]])], 1, [0.9, 6.1]),
  ]
  // Each tail ends in a slanted cut.
  const cuts = tails.map(([a, b]) => {
    const [ea, eb] = [a.at(-1)!, b.at(-1)!]
    return `M${fmt(ea[0])} ${fmt(ea[1])}L${fmt(eb[0])} ${fmt(eb[1])}`
  })
  return [...[...loops, ...tails].flatMap((edges) => edges.map(curve)), ...cuts]
}

export const RIBBON_BOW = drawBow()

/** One straight side of the frame and how it moves: half-waves of `amp` px, every `wave` px or so. */
interface Side {
  from: Pt
  to: Pt
  amp: number
  wave: number
  /** At least this many half-waves. */
  least: number
}

/**
 * The frame's two edge lines for a box `width` × `height` px, starting and ending
 * at the knot (top centre). Each side holds a whole number of waves, so the
 * corners meet them level whatever the size.
 */
export function ribbonFrame(width: number, height: number): string[] {
  const { inset, top, radius: r } = RIBBON
  const [x0, x1, y0, y1] = [inset, width - inset, top, height - inset]
  const cx = width / 2
  if (x1 - x0 < 4 * r || y1 - y0 < 4 * r) return []

  const sides: Side[] = [
    { from: [cx, y0], to: [x1 - r, y0], amp: 2.6, wave: 120, least: 1 },
    { from: [x1, y0 + r], to: [x1, y1 - r], amp: 5, wave: 115, least: 2 },
    { from: [x1 - r, y1], to: [x0 + r, y1], amp: 3.8, wave: 110, least: 2 },
    { from: [x0, y1 - r], to: [x0, y0 + r], amp: 5, wave: 115, least: 2 },
    { from: [x0 + r, y0], to: [cx, y0], amp: 2.6, wave: 120, least: 1 },
  ]
  // The corner after each side but the last: centre and starting angle, a quarter turn clockwise.
  const corners: [Pt, number][] = [
    [[x1 - r, y0 + r], -Math.PI / 2],
    [[x1 - r, y1 - r], 0],
    [[x0 + r, y1 - r], Math.PI / 2],
    [[x0 + r, y0 + r], Math.PI],
  ]

  const centre: Pt[] = []
  const half: number[] = []
  let turned = 0
  sides.forEach((side, index) => {
    const length = Math.hypot(side.to[0] - side.from[0], side.to[1] - side.from[1])
    const [ux, uy] = [(side.to[0] - side.from[0]) / length, (side.to[1] - side.from[1]) / length]
    const [nx, ny] = [uy, -ux]
    const halves = Math.max(side.least, Math.round(length / side.wave))
    // It turns over about once a wave, a whole number of times on each side.
    const twists = Math.max(1, Math.round(halves / 2))
    const steps = Math.max(2, Math.ceil(length / 6))
    for (let i = index ? 1 : 0; i <= steps; i++) {
      const s = (i / steps) * length
      const t = s / length
      // Level where it meets a corner or the knot, so nothing kinks there.
      const ease = smooth(0, 34, s) * smooth(0, 34, length - s)
      // No two waves quite the same size, as by hand.
      const hand = 1 + 0.25 * Math.sin(2.3 * halves * t + index)
      const d = side.amp * hand * ease * Math.sin(Math.PI * halves * t)
      centre.push([side.from[0] + ux * s + nx * d, side.from[1] + uy * s + ny * d])
      // Gathered thin into the knot.
      const twist = Math.cos(turned + Math.PI * twists * t)
      const knot =
        index === 0 ? smooth(0, 26, s) : index === sides.length - 1 ? smooth(0, 26, length - s) : 1
      half.push(HALF * twist * (0.3 + 0.7 * knot))
    }
    turned += Math.PI * twists
    const corner = corners[index]
    if (!corner) return
    const [[ox, oy], start] = corner
    const steps2 = 8
    for (let i = 1; i < steps2; i++) {
      const a = start + (Math.PI / 2) * (i / steps2)
      centre.push([ox + r * Math.cos(a), oy + r * Math.sin(a)])
      half.push(HALF * Math.cos(turned))
    }
  })
  const [a, b] = band(centre, half, [0.8, 3.9], runningLength(centre))
  return [curve(a), curve(b)]
}
