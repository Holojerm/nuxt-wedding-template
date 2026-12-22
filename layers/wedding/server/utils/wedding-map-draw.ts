// Draws the background of a Nearby or Travel map once, as an SVG of plain shapes, from
// OpenStreetMap data in OpenFreeMap's vector tiles (openfreemap.org: no account
// or key). The host stores the file and serves it itself, so a guest's browser
// never contacts a map provider. README.md › The maps.
//
// The file holds numbers only: no text, colours or scripts. The page draws each
// shape by id in the wedding's own colours, and lays names and pins over it.

import { MAP_HEIGHT, MAP_WIDTH, project, type MapBounds } from '../../shared/utils/wedding-map'
import type { WeddingMap } from '../../shared/utils/wedding-types'
import { readMapTile, type TileFeature } from './wedding-map-tiles'

const TILEJSON = 'https://tiles.openfreemap.org/planet'
const TILE_ORIGIN = 'https://tiles.openfreemap.org/'
// Their terms allow a download a person starts, with at most 4 requests at a
// time and a User-Agent of its own. A map here is at most 12 tiles.
const PARALLEL = 4
const MAX_TILES_ACROSS = 2.5
const MAX_ZOOM = 14
const MAX_TILE_BYTES = 4_000_000
const TIMEOUT_MS = 10_000
const MAX_LABELS = 36

const LAYERS: ReadonlySet<string> = new Set([
  'water',
  'waterway',
  'water_name',
  'landcover',
  'park',
  'landuse',
  'transportation',
  'place',
])

/** The shapes in the file, back to front. WeddingPlaceMap.vue gives each a colour. */
export const MAP_SHAPES = ['green', 'water', 'river', 'rail', 'street', 'road', 'highway'] as const
export type MapShape = (typeof MAP_SHAPES)[number]
type Shape = MapShape

const ROADS: Record<string, Shape> = {
  motorway: 'highway',
  trunk: 'highway',
  primary: 'road',
  secondary: 'road',
  tertiary: 'street',
  minor: 'street',
  rail: 'rail',
}
const GREEN_USES = new Set(['cemetery', 'stadium', 'pitch', 'zoo', 'garden'])

function shapeOf({ layer, kind, properties }: TileFeature): Shape | null {
  const name = String(properties.class ?? '')
  if (kind === 'polygon') {
    if (layer === 'water') return 'water'
    if (layer === 'landcover') return name === 'wood' || name === 'grass' ? 'green' : null
    if (layer === 'park') return 'green'
    return layer === 'landuse' && GREEN_USES.has(name) ? 'green' : null
  }
  if (kind !== 'line') return null
  if (layer === 'waterway') return name === 'river' || name === 'canal' ? 'river' : null
  return layer === 'transportation' ? (ROADS[name] ?? null) : null
}

interface Rect {
  left: number
  top: number
  right: number
  bottom: number
}

/** Cuts a closed ring to a rectangle (Sutherland–Hodgman). */
function clipRing(ring: number[], rect: Rect): number[] {
  let points = ring
  const edges: [0 | 1, number, 1 | -1][] = [
    [0, rect.left, 1],
    [0, rect.right, -1],
    [1, rect.top, 1],
    [1, rect.bottom, -1],
  ]
  for (const [axis, limit, sign] of edges) {
    const out: number[] = []
    for (let i = 0; i < points.length; i += 2) {
      const j = (i + 2) % points.length
      const a = points[i + axis]!
      const b = points[j + axis]!
      const aIn = (a - limit) * sign >= 0
      const bIn = (b - limit) * sign >= 0
      if (aIn) out.push(points[i]!, points[i + 1]!)
      if (aIn !== bIn) {
        const t = (limit - a) / (b - a)
        out.push(
          points[i]! + t * (points[j]! - points[i]!),
          points[i + 1]! + t * (points[j + 1]! - points[i + 1]!),
        )
      }
    }
    points = out
    if (!points.length) break
  }
  return points
}

/** The runs of a line that pass through a rectangle, each with one point beyond it. */
function clipLine(line: number[], rect: Rect): number[][] {
  const runs: number[][] = []
  let run: number[] = []
  for (let i = 0; i + 3 < line.length; i += 2) {
    const [x1, y1, x2, y2] = [line[i]!, line[i + 1]!, line[i + 2]!, line[i + 3]!]
    const outside =
      Math.max(x1, x2) < rect.left ||
      Math.min(x1, x2) > rect.right ||
      Math.max(y1, y2) < rect.top ||
      Math.min(y1, y2) > rect.bottom
    if (outside) {
      if (run.length) runs.push(run)
      run = []
    } else if (run.length) run.push(x2, y2)
    else run = [x1, y1, x2, y2]
  }
  if (run.length) runs.push(run)
  return runs
}

/** Drops points that bend a line by less than `tolerance` (Douglas–Peucker). */
function simplify(points: number[], tolerance: number): number[] {
  const last = points.length / 2 - 1
  if (last < 2) return points
  const keep = new Uint8Array(last + 1)
  keep[0] = keep[last] = 1
  const stack: [number, number][] = [[0, last]]
  while (stack.length) {
    const [from, to] = stack.pop()!
    const ax = points[from * 2]!
    const ay = points[from * 2 + 1]!
    const dx = points[to * 2]! - ax
    const dy = points[to * 2 + 1]! - ay
    const length = Math.hypot(dx, dy)
    let far = 0
    let at = -1
    for (let i = from + 1; i < to; i++) {
      const px = points[i * 2]! - ax
      const py = points[i * 2 + 1]! - ay
      const off = length ? Math.abs(px * dy - py * dx) / length : Math.hypot(px, py)
      if (off > far) {
        far = off
        at = i
      }
    }
    if (far > tolerance) {
      keep[at] = 1
      stack.push([from, at], [at, to])
    }
  }
  return points.filter((_, i) => keep[i >> 1])
}

/** Whole numbers, each step relative to the last: the shortest path data there is. */
function pathData(points: number[], closed: boolean): string {
  let x = Math.round(points[0]!)
  let y = Math.round(points[1]!)
  let data = `M${x} ${y}`
  let steps = ''
  for (let i = 2; i < points.length; i += 2) {
    const dx = Math.round(points[i]!) - x
    const dy = Math.round(points[i + 1]!) - y
    if (!dx && !dy) continue
    x += dx
    y += dy
    steps += `${steps && dx >= 0 ? ' ' : ''}${dx}${dy >= 0 ? ' ' : ''}${dy}`
  }
  if (!steps) return ''
  data += `l${steps}`
  return closed ? `${data}z` : data
}

function ringArea(ring: number[]): number {
  let sum = 0
  for (let i = 0; i < ring.length; i += 2) {
    const j = (i + 2) % ring.length
    sum += ring[i]! * ring[j + 1]! - ring[j]! * ring[i + 1]!
  }
  return Math.abs(sum / 2)
}

function lineLength(line: number[]): number {
  let sum = 0
  for (let i = 2; i < line.length; i += 2) {
    sum += Math.hypot(line[i]! - line[i - 2]!, line[i + 1]! - line[i - 1]!)
  }
  return sum
}

const inFrame = ([x = -1, y = -1]: number[]) =>
  x >= 0 && x <= MAP_WIDTH && y >= 0 && y <= MAP_HEIGHT

const PLACE_ORDER = ['city', 'town', 'village', 'suburb', 'quarter', 'neighbourhood', 'hamlet']

/** Control characters out, one line, and short enough to sit on a map. */
function cleanName(properties: TileFeature['properties']): string {
  const name = properties['name:en'] ?? properties['name:latin'] ?? properties.name
  if (typeof name !== 'string') return ''
  const clean = name
    .replace(/[\p{Cc}\p{Cf}<>]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return clean.length <= 32 ? clean : ''
}

export interface MapDrawing {
  svg: string
  map: Omit<WeddingMap, 'src'>
}

/** Turns decoded tiles into the drawing. Split from the download so it can be tested. */
export function drawMapTiles(
  bounds: MapBounds,
  tiles: { z: number; x: number; y: number; bytes: Uint8Array }[],
  /** The shapes to keep, and the least area of water or green worth drawing, in square px. */
  { keep = MAP_SHAPES, minArea = 40 }: { keep?: readonly MapShape[]; minArea?: number } = {},
): MapDrawing {
  const topLeft = project({ lat: bounds.north, lng: bounds.west })
  const bottomRight = project({ lat: bounds.south, lng: bounds.east })
  const scale = MAP_WIDTH / (bottomRight.x - topLeft.x)
  const paths: Record<Shape, string[]> = {
    green: [],
    water: [],
    river: [],
    rail: [],
    street: [],
    road: [],
    highway: [],
  }
  const places = new Map<string, { rank: number; x: number; y: number }>()
  const waters = new Map<string, { length: number; x: number; y: number }>()

  for (const tile of tiles) {
    const size = scale / 2 ** tile.z
    const left = (tile.x / 2 ** tile.z - topLeft.x) * scale
    const top = (tile.y / 2 ** tile.z - topLeft.y) * scale
    // Shapes run a hair past their tile so two tiles meet without a seam.
    const rect: Rect = {
      left: Math.max(left - 1, -8),
      top: Math.max(top - 1, -8),
      right: Math.min(left + size + 1, MAP_WIDTH + 8),
      bottom: Math.min(top + size + 1, MAP_HEIGHT + 8),
    }
    if (rect.left >= rect.right || rect.top >= rect.bottom) continue
    const toMap = (part: number[]) => part.map((value, i) => (i % 2 ? top : left) + value * size)

    for (const feature of readMapTile(tile.bytes, LAYERS)) {
      const found = shapeOf(feature)
      const shape = found && keep.includes(found) ? found : null
      if (shape && feature.kind === 'polygon') {
        for (const part of feature.parts) {
          const ring = clipRing(toMap(part), rect)
          if (ring.length < 6 || ringArea(ring) < minArea) continue
          paths[shape].push(pathData(simplify(ring, 0.9), true))
        }
      } else if (shape) {
        for (const part of feature.parts) {
          for (const run of clipLine(toMap(part), rect)) {
            paths[shape].push(pathData(simplify(run, 0.9), false))
          }
        }
      }

      const name =
        feature.layer === 'place' || feature.layer === 'water_name' || feature.layer === 'waterway'
          ? cleanName(feature.properties)
          : ''
      if (!name) continue
      if (feature.layer === 'place') {
        const order = PLACE_ORDER.indexOf(String(feature.properties.class))
        const point = toMap(feature.parts[0] ?? [])
        if (order < 0 || !inFrame(point)) continue
        const rank = order * 100 + Number(feature.properties.rank ?? 50)
        if (rank < (places.get(name)?.rank ?? Infinity)) {
          places.set(name, { rank, x: point[0]!, y: point[1]! })
        }
      } else if (
        // Lakes big enough to matter carry a line to write along; a pond or a
        // fountain is only a point. Seas and bays are points too.
        feature.layer === 'water_name'
          ? feature.kind === 'line' || feature.properties.class !== 'lake'
          : feature.properties.class === 'river'
      ) {
        // A river is named at the middle of its longest stretch on the map.
        const runs =
          feature.kind === 'point'
            ? feature.parts.map(toMap)
            : feature.parts.flatMap((part) => clipLine(toMap(part), rect))
        for (const run of runs) {
          const middle = Math.floor(run.length / 4) * 2
          const at = run.slice(middle, middle + 2)
          const length = lineLength(run)
          if (inFrame(at) && length > (waters.get(name)?.length ?? -1)) {
            waters.set(name, { length, x: at[0]!, y: at[1]! })
          }
        }
      }
    }
  }

  const label = (kind: 'place' | 'water', name: string, at: { x: number; y: number }) => ({
    name,
    x: Math.round((at.x / MAP_WIDTH) * 1e4) / 1e4,
    y: Math.round((at.y / MAP_HEIGHT) * 1e4) / 1e4,
    kind,
  })
  const labels: WeddingMap['labels'] = [
    ...[...places]
      .sort(([, a], [, b]) => a.rank - b.rank)
      .slice(0, MAX_LABELS - 4)
      .map(([name, at]) => label('place', name, at)),
    ...[...waters]
      .filter(([name]) => !places.has(name))
      .sort(([, a], [, b]) => b.length - a.length)
      .slice(0, 4)
      .map(([name, at]) => label('water', name, at)),
  ]
  const shapes = MAP_SHAPES.map((shape) => {
    const line = shape === 'green' || shape === 'water' ? '' : ' vector-effect="non-scaling-stroke"'
    return `<path id="${shape}"${line} d="${paths[shape].join('') || 'M0 0'}"/>`
  })
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MAP_WIDTH} ${MAP_HEIGHT}"><!-- © OpenMapTiles, data from OpenStreetMap (openstreetmap.org/copyright) -->${shapes.join('')}</svg>`,
    map: { width: MAP_WIDTH, height: MAP_HEIGHT, bounds, labels },
  }
}

/**
 * How the journey's drawings are made (DESIGN.md › The journey): shores and rivers only on the
 * whole route, with no pond small enough to read as a speck, and the highways too on a closer one.
 */
export const JOURNEY_DRAWING = {
  whole: { keep: ['water', 'river'], minArea: 1500 },
  close: { keep: ['water', 'river', 'highway'], minArea: 200 },
} as const satisfies Record<string, { keep: readonly MapShape[]; minArea: number }>

/** The tiles that cover an area, at the closest zoom that keeps them few. */
export function tilesFor(bounds: MapBounds): { z: number; x: number; y: number }[] {
  const topLeft = project({ lat: bounds.north, lng: bounds.west })
  const bottomRight = project({ lat: bounds.south, lng: bounds.east })
  const span = bottomRight.x - topLeft.x
  const z = Math.max(0, Math.min(MAX_ZOOM, Math.floor(Math.log2(MAX_TILES_ACROSS / span))))
  const n = 2 ** z
  const index = (value: number) => Math.min(n - 1, Math.max(0, Math.floor(value * n)))
  const out: { z: number; x: number; y: number }[] = []
  for (let y = index(topLeft.y); y <= index(bottomRight.y); y++) {
    for (let x = index(topLeft.x); x <= index(bottomRight.x); x++) out.push({ z, x, y })
  }
  return out
}

/**
 * Downloads the tiles for an area and draws it. Throws when the map service
 * does not answer: the caller keeps what it had, and the page works without.
 */
export async function drawMap(
  bounds: MapBounds,
  options: {
    /** Names the site to the tile service, as its terms ask. */
    userAgent: string
    fetch?: typeof globalThis.fetch
    keep?: readonly MapShape[]
    minArea?: number
  },
): Promise<MapDrawing> {
  const get = async (url: string): Promise<Response> => {
    const response = await (options.fetch ?? globalThis.fetch)(url, {
      headers: { 'User-Agent': options.userAgent },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    // Open sea has no tile.
    if (!response.ok && response.status !== 404) {
      throw new Error(`map tiles answered ${response.status}`)
    }
    return response
  }

  // The tile address carries the date of the data, so it is looked up each time.
  const about = (await (await get(TILEJSON)).json()) as { tiles?: string[] }
  const template = about.tiles?.[0]
  if (!template?.startsWith(TILE_ORIGIN)) throw new Error('map tiles have no address')

  const wanted = tilesFor(bounds)
  const tiles: Parameters<typeof drawMapTiles>[1] = []
  for (let i = 0; i < wanted.length; i += PARALLEL) {
    const batch = wanted.slice(i, i + PARALLEL).map(async (tile) => {
      const url = template
        .replace('{z}', `${tile.z}`)
        .replace('{x}', `${tile.x}`)
        .replace('{y}', `${tile.y}`)
      const response = await get(url)
      const bytes = response.status === 200 ? new Uint8Array(await response.arrayBuffer()) : null
      if (bytes && bytes.length > MAX_TILE_BYTES) throw new Error('map tile is too large')
      return { ...tile, bytes: bytes ?? new Uint8Array() }
    })
    tiles.push(...(await Promise.all(batch)))
  }
  return drawMapTiles(bounds, tiles, options)
}
