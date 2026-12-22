// The home page's map of the couple's years together, minus the drawing: where the camera
// looks and where each of them stands at any scroll position, and which drawings the map
// needs. Pure, so the page, the script that draws the maps and the tests share it.
// DESIGN.md › The journey.

import { MAP_HEIGHT, MAP_WIDTH, project, unproject, type MapBounds } from './wedding-map'
import type { JourneyStop, WeddingConfig, WeddingJourney, WeddingPosition } from './wedding-types'

/** A point in Web Mercator's 0..1 world, as `project()` gives it. */
export interface Point {
  x: number
  y: number
}
export interface Rect {
  x0: number
  y0: number
  x1: number
  y1: number
}

export const JOURNEY_LIMITS = { stops: 12, years: 24, name: 40, lines: 3, line: 90 } as const

const EARTH_KM = 40_075
/** The least ground a stop's view covers, so a town has country around it. */
const MIN_FRAME_KM = 24
/** Room around the places of a stop, as a share of the distance between them. */
const FRAME_GROW = 1.5
/**
 * How much of the scroll from one stop to the next is spent standing at each end: a stop is
 * read for 2 × DWELL of the way, and the rest is travel.
 */
export const DWELL = 0.3

const validPosition = (p: WeddingPosition | undefined) =>
  !!p &&
  Number.isFinite(p.lat) &&
  Number.isFinite(p.lng) &&
  Math.abs(p.lat) <= 85 &&
  Math.abs(p.lng) <= 180

/** What stops a journey from being drawn, in words for the couple. Empty when it can be. */
export function journeyProblems(journey: WeddingJourney): string[] {
  const problems: string[] = []
  const { stops } = journey
  if (stops.length < 2) problems.push('A journey needs at least two stops.')
  if (stops.length > JOURNEY_LIMITS.stops) {
    problems.push(`A journey has at most ${JOURNEY_LIMITS.stops} stops.`)
  }
  stops.forEach((stop, i) => {
    const at = `Stop ${i + 1}`
    if (!stop.years.trim()) problems.push(`${at} needs its years.`)
    if (stop.years.length > JOURNEY_LIMITS.years) {
      problems.push(`${at}: the years are at most ${JOURNEY_LIMITS.years} characters.`)
    }
    for (const place of stop.second ? [stop.first, stop.second] : [stop.first]) {
      if (!place.name.trim()) problems.push(`${at} needs the name of each place.`)
      if (place.name.length > JOURNEY_LIMITS.name) {
        problems.push(`${at}: "${place.name}" is longer than ${JOURNEY_LIMITS.name} characters.`)
      }
      if (!validPosition(place.position)) problems.push(`${at}: "${place.name}" needs a position.`)
    }
    const lines = stop.lines ?? []
    if (lines.length > JOURNEY_LIMITS.lines) {
      problems.push(`${at} has at most ${JOURNEY_LIMITS.lines} lines.`)
    }
    if (lines.some((line) => !line.trim() || line.length > JOURNEY_LIMITS.line)) {
      problems.push(`${at}: each line is 1 to ${JOURNEY_LIMITS.line} characters.`)
    }
  })
  return problems
}

const samePosition = (a: WeddingPosition, b: WeddingPosition) =>
  Math.abs(a.lat - b.lat) < 1e-4 && Math.abs(a.lng - b.lng) < 1e-4

/** Whether the two of them lived in different places during a stop. */
export const isApart = (stop: JourneyStop): boolean =>
  !!stop.second && !samePosition(stop.first.position, stop.second.position)

/** Where one of them (0 is `couple.first`) was during a stop. */
export const homeOf = (stop: JourneyStop, who: 0 | 1): WeddingPosition =>
  who === 1 && stop.second ? stop.second.position : stop.first.position

export function rectOf(points: Point[]): Rect {
  return {
    x0: Math.min(...points.map((p) => p.x)),
    y0: Math.min(...points.map((p) => p.y)),
    x1: Math.max(...points.map((p) => p.x)),
    y1: Math.max(...points.map((p) => p.y)),
  }
}

export const unionRect = (a: Rect, b: Rect): Rect => ({
  x0: Math.min(a.x0, b.x0),
  y0: Math.min(a.y0, b.y0),
  x1: Math.max(a.x1, b.x1),
  y1: Math.max(a.y1, b.y1),
})

const around = (center: Point, w: number, h: number): Rect => ({
  x0: center.x - w / 2,
  y0: center.y - h / 2,
  x1: center.x + w / 2,
  y1: center.y + h / 2,
})
const centerOf = (r: Rect): Point => ({ x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2 })
export const spanOf = (r: Rect): number => Math.max(r.x1 - r.x0, r.y1 - r.y0)

/** What the map shows while a stop is read: its places with country around them. */
export function stopFrame(stop: JourneyStop): Rect {
  const positions = [homeOf(stop, 0), homeOf(stop, 1)]
  const box = rectOf(positions.map(project))
  const lat = (positions[0]!.lat + positions[1]!.lat) / 2
  const least = MIN_FRAME_KM / (EARTH_KM * Math.cos((lat * Math.PI) / 180))
  return around(
    centerOf(box),
    Math.max((box.x1 - box.x0) * FRAME_GROW, least),
    Math.max((box.y1 - box.y0) * FRAME_GROW, least),
  )
}

/**
 * Between two views, zoomed about the smaller one: the larger one's centre is reached as its
 * size is, so what was in view stays in view.
 */
export function zoomBetween(a: Rect, b: Rect, u: number): Rect {
  const wa = a.x1 - a.x0
  const wb = b.x1 - b.x0
  const w = wa * (wb / wa) ** u
  const h = (a.y1 - a.y0) * ((b.y1 - b.y0) / (a.y1 - a.y0)) ** u
  const k = Math.abs(wb - wa) > 1e-12 ? (w - wa) / (wb - wa) : u
  const ca = centerOf(a)
  const cb = centerOf(b)
  return around({ x: ca.x + (cb.x - ca.x) * k, y: ca.y + (cb.y - ca.y) * k }, w, h)
}

export const easeInOut = (u: number): number =>
  u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2
const clamp01 = (u: number) => Math.min(1, Math.max(0, u))

/** A point along a gentle arc from `a` to `b`, the same arc both ways. */
export function arcPoint(a: Point, b: Point, u: number): Point {
  const [p, q, sign] = a.x < b.x || (a.x === b.x && a.y < b.y) ? [a, b, 1] : [b, a, -1]
  const s = sign === 1 ? u : 1 - u
  const dx = q.x - p.x
  const dy = q.y - p.y
  const c = { x: (p.x + q.x) / 2 + dy * 0.18, y: (p.y + q.y) / 2 - dx * 0.18 }
  const r = 1 - s
  return {
    x: r * r * p.x + 2 * r * s * c.x + s * s * q.x,
    y: r * r * p.y + 2 * r * s * c.y + s * s * q.y,
  }
}

export interface JourneyPerson {
  at: Point
  /** How far along a trip they are, 0..1, or null while they stand still. */
  walking: number | null
}

export interface JourneyState {
  camera: Rect
  people: [JourneyPerson, JourneyPerson]
  /** The last stop reached: its places and every earlier one's are named on the map. */
  reached: number
  /**
   * Moves from one stop to the next, each drawn up to `share` of the way: the latest at full
   * `alpha` and older ones faint, so the map never carries more than one strong line.
   */
  trails: { from: Point; to: Point; share: number; alpha: number }[]
  /** A visit under way while they live apart: the way from home, up to where the visitor is. */
  visits: { from: Point; to: Point; share: number }[]
}

/** How strongly an older move stays on the map. */
const FADED = 0.22

function trailsBefore(stops: JourneyStop[], last: number): (JourneyState['trails'][number] & { k: number })[] {
  const trails: (JourneyState['trails'][number] & { k: number })[] = []
  for (let k = 0; k < last; k++) {
    for (const who of [0, 1] as const) {
      const from = homeOf(stops[k]!, who)
      const to = homeOf(stops[k + 1]!, who)
      if (samePosition(from, to)) continue
      const trail = { from: project(from), to: project(to), share: 1, alpha: 1, k }
      const twin = trails.some(
        (t) =>
          Math.abs(t.from.x - trail.from.x) + Math.abs(t.from.y - trail.from.y) < 1e-9 &&
          Math.abs(t.to.x - trail.to.x) + Math.abs(t.to.y - trail.to.y) < 1e-9,
      )
      if (!twin) trails.push(trail)
    }
  }
  return trails
}

/**
 * Everything on the map at scroll position `t`, where `t = i` is stop `i` read in the middle of
 * the screen and fractions are the way between. Reading a stop apart, first the second of them
 * visits the first and goes home, then the other way round.
 */
export function journeyState(journey: WeddingJourney, t: number): JourneyState {
  const { stops } = journey
  const n = stops.length
  const at = Math.min(Math.max(t, -0.5), n - 0.5)
  const a = Math.floor(at)
  const f = at - a
  const travelling = a >= 0 && a < n - 1 && f > DWELL && f < 1 - DWELL

  if (travelling) {
    const u = (f - DWELL) / (1 - 2 * DWELL)
    const e = easeInOut(u)
    const from = stops[a]!
    const to = stops[a + 1]!
    const fa = stopFrame(from)
    const fb = stopFrame(to)
    const both = unionRect(fa, fb)
    const camera =
      u < 0.5 ? zoomBetween(fa, both, easeInOut(u * 2)) : zoomBetween(fb, both, easeInOut(2 - u * 2))
    const person = (who: 0 | 1): JourneyPerson => {
      const p = project(homeOf(from, who))
      const q = project(homeOf(to, who))
      return samePosition(homeOf(from, who), homeOf(to, who))
        ? { at: p, walking: null }
        : { at: arcPoint(p, q, e), walking: e }
    }
    // The last move fades as the next is drawn.
    const trails = trailsBefore(stops, a).map(({ k, ...trail }) => ({
      ...trail,
      alpha: k === a - 1 ? 1 - (1 - FADED) * e : FADED,
    }))
    for (const { k: _, ...trail } of trailsBefore([from, to], 1)) trails.push({ ...trail, share: e })
    return {
      camera,
      people: [person(0), person(1)],
      reached: e > 0.5 ? a + 1 : a,
      trails,
      visits: [],
    }
  }

  const s = Math.min(n - 1, Math.max(0, f <= DWELL ? a : a + 1))
  const stop = stops[s]!
  const v = clamp01(s === a ? (f + DWELL) / (2 * DWELL) : (f - (1 - DWELL)) / (2 * DWELL))
  const homes = [project(homeOf(stop, 0)), project(homeOf(stop, 1))] as const
  const people: [JourneyPerson, JourneyPerson] = [
    { at: homes[0], walking: null },
    { at: homes[1], walking: null },
  ]
  const visits: JourneyState['visits'] = []
  if (isApart(stop)) {
    const visitor = v < 0.5 ? 1 : 0
    const h = v < 0.5 ? v * 2 : v * 2 - 1
    const out = h < 0.35 ? easeInOut(h / 0.35) : h < 0.65 ? 1 : easeInOut(1 - (h - 0.65) / 0.35)
    if (out > 0) {
      people[visitor] = {
        at: arcPoint(homes[visitor], homes[1 - visitor]!, out),
        walking: out < 1 ? out : null,
      }
      visits.push({ from: homes[visitor], to: homes[1 - visitor]!, share: out })
    }
  }
  const trails = trailsBefore(stops, s).map(({ k, ...trail }) => ({
    ...trail,
    alpha: k === s - 1 ? 1 : FADED,
  }))
  return { camera: stopFrame(stop), people, reached: s, trails, visits }
}

/**
 * The journey as the page draws it: the couple's stops, then the wedding itself, at the venue,
 * when the site has the venue's position. Its words are the site's own facts: `when` (the date as
 * the page writes it), the venue's name and the city. Nothing is written for the couple.
 */
export function journeyToWedding(
  wedding: Pick<WeddingConfig, 'venue' | 'city'> & { journey: WeddingJourney },
  when: string,
): { journey: WeddingJourney; ending: boolean } {
  const { journey, venue } = wedding
  const last = journey.stops.at(-1)
  if (!venue.position || !last) return { journey, ending: false }
  const ending: JourneyStop = {
    years: when,
    first: { name: venue.name, position: venue.position },
    ...(wedding.city ? { lines: [wedding.city] } : {}),
  }
  return { journey: { ...journey, stops: [...journey.stops, ending] }, ending: true }
}

/** The view of every stop at once: for guests who asked for less motion. */
export const wholeJourney = (journey: WeddingJourney): Rect =>
  journey.stops.map(stopFrame).reduce(unionRect)

/**
 * A drawing big enough for a view of `r` in a map box anywhere from 3:4 to 4:3, in the
 * drawing's own 4:3.
 */
function drawingAround(r: Rect): Rect {
  const w = r.x1 - r.x0
  const h = r.y1 - r.y0
  const needW = Math.max(w, (h * 3) / 4) * 1.25
  const needH = Math.max(h, (w * 4) / 3) * 1.25
  const width = Math.max(needW, (needH * MAP_WIDTH) / MAP_HEIGHT)
  return around(centerOf(r), width, (width * MAP_HEIGHT) / MAP_WIDTH)
}

export function rectBounds(r: Rect): MapBounds {
  const topLeft = unproject({ x: r.x0, y: r.y0 })
  const bottomRight = unproject({ x: r.x1, y: r.y1 })
  const round = (value: number) => Math.round(value * 1e5) / 1e5
  return {
    north: round(topLeft.lat),
    west: round(topLeft.lng),
    south: round(bottomRight.lat),
    east: round(bottomRight.lng),
  }
}

export function boundsRect(bounds: MapBounds): Rect {
  const topLeft = project({ lat: bounds.north, lng: bounds.west })
  const bottomRight = project({ lat: bounds.south, lng: bounds.east })
  return { x0: topLeft.x, y0: topLeft.y, x1: bottomRight.x, y1: bottomRight.y }
}

/** Stops whose view is under this share of the whole route's get a closer drawing. */
const CLOSE = 1 / 5

/**
 * The areas to draw: the whole route, then one closer drawing for each group of stops that
 * would be lost on it, so a move across town has streets and shores of its own.
 */
export function journeyDrawings(journey: WeddingJourney): MapBounds[] {
  if (!journey.stops.length) return []
  const frames = journey.stops.map(stopFrame)
  const whole = frames.reduce(unionRect)
  const groups: Rect[] = []
  for (const frame of frames.filter((f) => spanOf(f) < spanOf(whole) * CLOSE)) {
    const grown = around(centerOf(frame), spanOf(frame) * 2, spanOf(frame) * 2)
    const near = groups.findIndex(
      (g) => grown.x0 < g.x1 && grown.x1 > g.x0 && grown.y0 < g.y1 && grown.y1 > g.y0,
    )
    if (near < 0) groups.push(frame)
    else groups[near] = unionRect(groups[near]!, frame)
  }
  return [whole, ...groups].map(drawingAround).map(rectBounds)
}
