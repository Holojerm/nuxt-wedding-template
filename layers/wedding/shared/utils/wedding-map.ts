// The Nearby and Travel maps, minus the drawing: which area each covers, which
// places get a pin, and where pins and names go at a given size. Pure, so the
// pages, the server that draws a map (server/utils/wedding-map-draw.ts) and the
// tests share it. DESIGN.md › The maps.

import type { WeddingConfig, WeddingMap, WeddingPlace, WeddingPosition } from './wedding-types'

type Guide = NonNullable<WeddingConfig['guide']>
type Travel = WeddingConfig['travel']
export type MapBounds = WeddingMap['bounds']

/** The drawing's own size. The page scales it; only the 4:3 shape is fixed. */
export const MAP_WIDTH = 1600
export const MAP_HEIGHT = 1200

const EARTH_KM = 40_075
/** The least ground a map covers side to side, so one café next door still has streets around it. */
const MIN_SPAN_KM = 1.2
/** Room between the outermost pin and the edge, as a share of the span. */
const PADDING = 0.14

/** Web Mercator, with the whole world as 0..1 on both axes and north at the top. */
export function project({ lat, lng }: WeddingPosition): { x: number; y: number } {
  const radians = (lat * Math.PI) / 180
  return {
    x: (lng + 180) / 360,
    y: (1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2,
  }
}

export function unproject({ x, y }: { x: number; y: number }): WeddingPosition {
  return {
    lat: (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI,
    lng: x * 360 - 180,
  }
}

/** Straight-line distance. Roads are longer, so it checks a position and is never shown to guests. */
export function distanceKm(a: WeddingPosition, b: WeddingPosition): number {
  const rad = Math.PI / 180
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2
  return (EARTH_KM / Math.PI) * Math.asin(Math.min(1, Math.sqrt(h)))
}

/**
 * The area to draw: the venue and the places around it, in the drawing's shape.
 * Null without a venue position and at least one place's. A place many times
 * farther out than the rest is left off, because keeping it would push every
 * other pin into one spot.
 */
export function mapBounds(
  venue: WeddingPosition | undefined,
  places: WeddingPosition[],
): MapBounds | null {
  if (!venue || !places.length) return null

  const distances = places.map((place) => distanceKm(venue, place)).sort((a, b) => a - b)
  const median = distances[Math.floor(distances.length / 2)]!
  const reach = Math.max(5, median * 4)
  const near = places.filter((place) => distanceKm(venue, place) <= reach)

  const points = [venue, ...near].map(project)
  const xs = points.map((point) => point.x)
  const ys = points.map((point) => point.y)
  const west = Math.min(...xs)
  const east = Math.max(...xs)
  const north = Math.min(...ys)
  const south = Math.max(...ys)
  const least = MIN_SPAN_KM / (EARTH_KM * Math.cos((venue.lat * Math.PI) / 180))
  const grow = 1 / (1 - 2 * PADDING)
  const aspect = MAP_WIDTH / MAP_HEIGHT
  const width = Math.max((east - west) * grow, (south - north) * grow * aspect, least)
  const height = width / aspect
  const center = { x: (west + east) / 2, y: (north + south) / 2 }
  const topLeft = unproject({ x: center.x - width / 2, y: center.y - height / 2 })
  const bottomRight = unproject({ x: center.x + width / 2, y: center.y + height / 2 })
  const round = (value: number) => Math.round(value * 1e5) / 1e5
  return {
    north: round(topLeft.lat),
    west: round(topLeft.lng),
    south: round(bottomRight.lat),
    east: round(bottomRight.lng),
  }
}

const positions = (places: WeddingPlace[]) =>
  places.flatMap((place) => (place.position ? [place.position] : []))

/** The Nearby map's area: the venue and the things to do. */
export const guideMapBounds = (venue: WeddingPosition | undefined, guide: Guide | undefined) =>
  mapBounds(venue, positions((guide?.sections ?? []).flatMap((section) => section.items)))

/** The Travel map's area: the venue and the places to stay. */
export const travelMapBounds = (venue: WeddingPosition | undefined, travel: Travel) =>
  mapBounds(venue, positions(travel.hotels))

export const sameBounds = (a: MapBounds, b: MapBounds): boolean =>
  a.north === b.north && a.south === b.south && a.east === b.east && a.west === b.west

/** Where a position falls on a map, as shares of its width and height. Null when it is off it. */
export function onMap(
  bounds: MapBounds,
  position: WeddingPosition,
): { x: number; y: number } | null {
  const topLeft = project({ lat: bounds.north, lng: bounds.west })
  const bottomRight = project({ lat: bounds.south, lng: bounds.east })
  const at = project(position)
  // Rounded because browsers differ from the server in the last digit of a tangent,
  // and the page must come out the same on both.
  const share = (value: number) => Math.round(value * 1e4) / 1e4
  const x = share((at.x - topLeft.x) / (bottomRight.x - topLeft.x))
  const y = share((at.y - topLeft.y) / (bottomRight.y - topLeft.y))
  return x >= 0 && x <= 1 && y >= 0 && y <= 1 ? { x, y } : null
}

export interface NumberedItem {
  item: WeddingPlace
  /** The element id on the page: `place-2-1`. */
  id: string
  /** Where it is kept in the wedding's content: `guide.sections[1].items[0]`. */
  field: string
  /** The number on its pin and beside its name. Null when it is not on the map. */
  number: number | null
  at: { x: number; y: number } | null
}

/** Lists of places with their pin numbers, counted through the page in reading order. */
function numberPlaces(
  lists: { places: WeddingPlace[]; id: string; field: string }[],
  map: WeddingMap | undefined,
): NumberedItem[][] {
  let next = 1
  return lists.map((list) =>
    list.places.map((item, i) => {
      const at = map && item.position ? onMap(map.bounds, item.position) : null
      return {
        item,
        id: `${list.id}-${i + 1}`,
        field: `${list.field}[${i}]`,
        number: at ? next++ : null,
        at,
      }
    }),
  )
}

/** Every Nearby section's places, numbered. */
export const numberGuide = (guide: Guide, map: WeddingMap | undefined): NumberedItem[][] =>
  numberPlaces(
    guide.sections.map((section, s) => ({
      places: section.items,
      id: `place-${s + 1}`,
      field: `guide.sections[${s}].items`,
    })),
    map,
  )

/** The places to stay, numbered. */
export const numberStays = (travel: Travel, map: WeddingMap | undefined): NumberedItem[] =>
  numberPlaces([{ places: travel.hotels, id: 'stay', field: 'travel.hotels' }], map)[0]!

/** "1, 3–5": the numbers on a pin that stands for several places. */
export function numberRanges(numbers: number[]): string {
  const runs: [number, number][] = []
  for (const n of [...numbers].sort((a, b) => a - b)) {
    const last = runs.at(-1)
    if (last && n === last[1] + 1) last[1] = n
    else runs.push([n, n])
  }
  return runs
    .map(([from, to]) => (from === to ? `${from}` : `${from}${to === from + 1 ? ', ' : '–'}${to}`))
    .join(', ')
}

export interface MapMarker {
  x: number
  y: number
  text: string
  places: NumberedItem[]
}
export interface MapLayout {
  markers: MapMarker[]
  labels: { x: number; y: number; name: string; kind: 'place' | 'water' }[]
}

interface Box {
  x: number
  y: number
  w: number
  h: number
}
const overlaps = (a: Box, b: Box, gap: number) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 + gap && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + gap

// CSS pixels, matching the classes in WeddingPlaceMap.vue.
const PIN_HEIGHT = 26
const VENUE_SIZE = 32
const pinText = (places: NumberedItem[]) => {
  const ranges = numberRanges(places.map((place) => place.number!))
  return ranges.length > 12 ? `${places.length} places` : ranges
}
const pinWidth = (text: string) => Math.max(PIN_HEIGHT, 14 + text.length * 8)

/**
 * Pins and names for a map shown `width` pixels wide. Pins that would cover one
 * another become one pin that names them all, nothing covers the venue, and a
 * name that does not fit is left out.
 */
export function layoutMap(
  map: WeddingMap,
  venue: WeddingPosition,
  places: NumberedItem[],
  width: number,
): MapLayout {
  const height = (width * map.height) / map.width
  const venueAt = onMap(map.bounds, venue)
  const venueBox: Box | null = venueAt && {
    x: venueAt.x * width,
    y: venueAt.y * height,
    w: VENUE_SIZE,
    h: VENUE_SIZE,
  }

  type Pin = Box & { places: NumberedItem[] }
  const pinFor = (group: NumberedItem[]): Pin => {
    const w = pinWidth(pinText(group))
    const mean = (axis: 'x' | 'y') =>
      group.reduce((sum, place) => sum + place.at![axis], 0) / group.length
    const pin = { x: mean('x') * width, y: mean('y') * height, w, h: PIN_HEIGHT, places: group }
    if (venueBox && overlaps(pin, venueBox, 1)) {
      // Beside the venue, on whichever side the place really is.
      const side = pin.x < venueBox.x ? -1 : 1
      pin.x = venueBox.x + side * ((venueBox.w + w) / 2 + 2)
    }
    pin.x = Math.min(width - w / 2 - 2, Math.max(w / 2 + 2, pin.x))
    pin.y = Math.min(height - PIN_HEIGHT / 2 - 2, Math.max(PIN_HEIGHT / 2 + 2, pin.y))
    return pin
  }

  let pins = places.filter((place) => place.at).map((place) => pinFor([place]))
  for (let merged = true; merged;) {
    merged = false
    outer: for (let a = 0; a < pins.length; a++) {
      for (let b = a + 1; b < pins.length; b++) {
        if (!overlaps(pins[a]!, pins[b]!, 0)) continue
        const joined = pinFor(
          [...pins[a]!.places, ...pins[b]!.places].sort((p, q) => p.number! - q.number!),
        )
        pins = [...pins.filter((_, i) => i !== a && i !== b), joined]
        merged = true
        break outer
      }
    }
  }
  // Reading order, so the keyboard walks the pins as the list does.
  pins.sort((a, b) => a.places[0]!.number! - b.places[0]!.number!)

  const taken: Box[] = [...pins, ...(venueBox ? [venueBox] : [])]
  const labels: MapLayout['labels'] = []
  // The towns the places are in come first, then the rest by size.
  const beside = (label: { x: number; y: number }) =>
    pins.some((pin) => Math.hypot(pin.x - label.x * width, pin.y - label.y * height) < 36)
  const wanted = [
    ...map.labels.filter((label) => beside(label)),
    ...map.labels.filter((label) => !beside(label)),
  ]
  for (const label of wanted) {
    const w = label.name.length * 6.4 + 6
    const h = 15
    const x = label.x * width
    const y = label.y * height
    for (const shift of [0, 14, -14, 22, -22, 30, -30]) {
      const box = { x, y: y + shift, w, h }
      const inside =
        x - w / 2 > 3 && x + w / 2 < width - 3 && box.y - h / 2 > 3 && box.y + h / 2 < height - 3
      if (!inside || taken.some((other) => overlaps(box, other, 2))) continue
      taken.push(box)
      labels.push({ x: x / width, y: box.y / height, name: label.name, kind: label.kind })
      break
    }
  }

  return {
    markers: pins.map((pin) => ({
      x: pin.x / width,
      y: pin.y / height,
      text: pinText(pin.places),
      places: pin.places,
    })),
    labels,
  }
}
