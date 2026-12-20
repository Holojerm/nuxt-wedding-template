import { describe, expect, it } from 'vitest'

import { drawMap, drawMapTiles, MAP_SHAPES, tilesFor } from '../server/utils/wedding-map-draw'
import { readMapTile } from '../server/utils/wedding-map-tiles'
import { homePhotos, placePhoto } from '../shared/utils/wedding'
import {
  distanceKm,
  guideMapBounds,
  layoutMap,
  numberGuide,
  numberRanges,
  numberStays,
  onMap,
  project,
  travelMapBounds,
  unproject,
} from '../shared/utils/wedding-map'
import type { WeddingConfig, WeddingMap, WeddingPosition } from '../shared/utils/wedding-types'
import { mayatheo } from '../weddings/mayatheo'

const VENUE = { lat: 40.43895, lng: -79.94771 }
const guideOf = (...positions: (WeddingPosition | undefined)[]) => ({
  intro: '',
  sections: [
    {
      title: 'Places',
      items: positions.map((position, i) => ({ name: `P${i + 1}`, note: '', position })),
    },
  ],
})
const mapOf = (guide: ReturnType<typeof guideOf>, labels: WeddingMap['labels'] = []) => ({
  src: '/map.svg',
  width: 1600,
  height: 1200,
  bounds: guideMapBounds(VENUE, guide)!,
  labels,
})

describe('the area a map covers', () => {
  it('needs the venue and at least one place', () => {
    expect(guideMapBounds(undefined, guideOf(VENUE))).toBeNull()
    expect(guideMapBounds(VENUE, guideOf(undefined))).toBeNull()
    expect(guideMapBounds(VENUE, undefined)).toBeNull()
  })

  it('holds the venue and the places, in the drawing’s shape', () => {
    const places = [
      { lat: 40.4447, lng: -79.953 },
      { lat: 40.4344, lng: -79.9428 },
    ]
    const bounds = guideMapBounds(VENUE, guideOf(...places))!
    for (const place of [VENUE, ...places]) {
      const at = onMap(bounds, place)!
      expect(at.x).toBeGreaterThan(0.1)
      expect(at.x).toBeLessThan(0.9)
      expect(at.y).toBeGreaterThan(0.1)
      expect(at.y).toBeLessThan(0.9)
    }
    const a = project({ lat: bounds.north, lng: bounds.west })
    const b = project({ lat: bounds.south, lng: bounds.east })
    expect((b.x - a.x) / (b.y - a.y)).toBeCloseTo(4 / 3, 1)
  })

  it('still shows streets around a place at the venue’s door', () => {
    const bounds = guideMapBounds(VENUE, guideOf(VENUE))!
    const across = distanceKm(
      { lat: VENUE.lat, lng: bounds.west },
      { lat: VENUE.lat, lng: bounds.east },
    )
    expect(across).toBeGreaterThan(1)
  })

  it('leaves out a place far beyond the rest, which then has no number', () => {
    const near = { lat: 40.4447, lng: -79.953 }
    const far = { lat: 41.5, lng: -79.9 }
    const guide = guideOf(near, far, near)
    const numbers = numberGuide(guide, mapOf(guide))[0]!.map((entry) => entry.number)
    expect(numbers).toEqual([1, null, 2])
  })

  it('projects there and back', () => {
    const back = unproject(project(VENUE))
    expect(back.lat).toBeCloseTo(VENUE.lat, 6)
    expect(back.lng).toBeCloseTo(VENUE.lng, 6)
  })
})

const travelOf = (...positions: (WeddingPosition | undefined)[]): WeddingConfig['travel'] => ({
  intro: '',
  gettingThere: [],
  hotels: positions.map((position, i) => ({ name: `H${i + 1}`, address: '', position })),
})

describe('the Travel map', () => {
  it('covers the venue and the places to stay, not the Nearby places', () => {
    const downtown = { lat: 40.44137, lng: -79.99628 }
    const bounds = travelMapBounds(VENUE, travelOf(downtown, undefined))!
    expect(onMap(bounds, VENUE)).not.toBeNull()
    expect(onMap(bounds, downtown)).not.toBeNull()
    expect(travelMapBounds(VENUE, travelOf(undefined))).toBeNull()
    expect(travelMapBounds(undefined, travelOf(downtown))).toBeNull()
    // A stay outside the Nearby map still gets a pin on its own.
    const nearby = guideMapBounds(VENUE, guideOf({ lat: 40.4447, lng: -79.953 }))!
    expect(onMap(nearby, downtown)).toBeNull()
  })

  it('numbers only the stays it shows, and says where each is kept', () => {
    const travel = travelOf({ lat: 40.4451, lng: -79.9549 }, undefined, VENUE)
    const map = {
      src: '/t.svg',
      width: 1600,
      height: 1200,
      bounds: travelMapBounds(VENUE, travel)!,
      labels: [],
    }
    const stays = numberStays(travel, map)
    expect(stays.map((stay) => stay.number)).toEqual([1, null, 2])
    expect(stays.map((stay) => stay.id)).toEqual(['stay-1', 'stay-2', 'stay-3'])
    expect(stays.map((stay) => stay.field)).toEqual([
      'travel.hotels[0]',
      'travel.hotels[1]',
      'travel.hotels[2]',
    ])
    expect(numberStays(travel, undefined).every((stay) => stay.number === null)).toBe(true)
  })
})

describe('pins and names', () => {
  it('writes runs of numbers short', () => {
    expect(numberRanges([4, 1, 2, 3, 7])).toBe('1–4, 7')
    expect(numberRanges([2, 1])).toBe('1, 2')
    expect(numberRanges([5])).toBe('5')
  })

  it('joins pins that would overlap, loses none, and covers nothing', () => {
    const guide = guideOf(
      ...Array.from({ length: 40 }, (_, i) => ({
        lat: VENUE.lat + Math.sin(i) * 0.01,
        lng: VENUE.lng + Math.cos(i * 1.7) * 0.012,
      })),
      VENUE,
    )
    const entries = numberGuide(guide, mapOf(guide)).flat()
    for (const width of [340, 540]) {
      const { markers } = layoutMap(mapOf(guide), VENUE, entries, width)
      const held = markers.flatMap((marker) => marker.places.map((place) => place.number))
      expect(held.toSorted((a, b) => a! - b!)).toEqual(entries.map((entry) => entry.number))
      expect(markers.length).toBeLessThan(entries.length)
      for (const [i, a] of markers.entries()) {
        for (const b of markers.slice(i + 1)) {
          const apart =
            Math.abs(a.x - b.x) * width >= 25.9 || Math.abs(a.y - b.y) * width * 0.75 >= 25.9
          expect(apart).toBe(true)
        }
      }
    }
  })

  it('drops a name that has no room', () => {
    const guide = guideOf({ lat: 40.4447, lng: -79.953 })
    const label = { name: 'Oakland', x: 0.5, y: 0.2, kind: 'place' as const }
    const same = { ...label, name: 'Somewhere else entirely' }
    const map = mapOf(guide, [
      label,
      ...Array.from({ length: 12 }, (_, i) => ({ ...same, name: `${same.name} ${i}` })),
    ])
    const { labels } = layoutMap(map, VENUE, numberGuide(guide, map).flat(), 340)
    expect(labels[0]!.name).toBe('Oakland')
    expect(labels.length).toBeLessThan(8)
  })
})

// ── A hand-made tile: one water square, one road, one town ──────────────────
const varint = (n: number): number[] => (n < 128 ? [n] : [(n & 127) | 128, ...varint(n >>> 7)])
const field = (id: number, wire: number) => varint((id << 3) | wire)
const bytes = (id: number, body: number[]) => [...field(id, 2), ...varint(body.length), ...body]
const text = (id: number, value: string) => bytes(id, [...new TextEncoder().encode(value)])
const zig = (n: number) => (n < 0 ? -n * 2 - 1 : n * 2)
const geometry = (...commands: [id: number, ...deltas: number[]][]) =>
  commands.flatMap(([id, ...deltas]) => [
    ...varint((Math.max(1, deltas.length / 2) << 3) | id),
    ...deltas.flatMap((n) => varint(zig(n))),
  ])
function layer(
  name: string,
  type: number,
  tags: Record<string, string>,
  shape: number[],
): number[] {
  const keys = Object.keys(tags)
  const pairs = keys.flatMap((_, i) => [i, i])
  const feature = [...bytes(2, pairs), ...field(3, 0), type, ...bytes(4, shape)]
  return bytes(3, [
    ...text(1, name),
    ...bytes(2, feature),
    ...keys.flatMap((key) => text(3, key)),
    ...keys.flatMap((key) => bytes(4, text(1, tags[key]!))),
    ...field(5, 0),
    ...varint(4096),
  ])
}
const TILE = new Uint8Array([
  ...layer(
    'water',
    3,
    { class: 'lake' },
    geometry([1, 0, 0], [2, 2048, 0, 0, 2048, -2048, 0], [7]),
  ),
  ...layer('transportation', 2, { class: 'primary' }, geometry([1, 0, 4096], [2, 4096, -4096])),
  ...layer('place', 1, { class: 'town', name: 'A <b>Town</b>' }, geometry([1, 2048, 2048])),
  ...layer('poi', 1, { class: 'shop', name: 'Not asked for' }, geometry([1, 10, 10])),
])

describe('the drawing', () => {
  const guide = guideOf({ lat: 40.4447, lng: -79.953 })
  const bounds = guideMapBounds(VENUE, guide)!

  it('reads only the layers asked for', () => {
    const features = readMapTile(TILE, new Set(['water', 'place']))
    expect(features.map((feature) => feature.layer)).toEqual(['water', 'place'])
    expect(features[0]!.parts).toEqual([[0, 0, 0.5, 0, 0.5, 0.5, 0, 0.5, 0, 0]])
    expect(features[1]!.properties).toEqual({ class: 'town', name: 'A <b>Town</b>' })
  })

  it('refuses bytes that are not a tile', () => {
    expect(() => readMapTile(TILE.subarray(0, 40), new Set(['water']))).toThrow()
    expect(() => readMapTile(new TextEncoder().encode('<html>'), new Set(['water']))).toThrow()
  })

  it('is a file of numbers with every shape the page draws', () => {
    const tiles = tilesFor(bounds).map((tile) => ({ ...tile, bytes: TILE }))
    const { svg, map } = drawMapTiles(bounds, tiles)
    for (const shape of MAP_SHAPES) expect(svg).toContain(`<path id="${shape}"`)
    for (const [, data] of svg.matchAll(/ d="([^"]*)"/g)) expect(data).toMatch(/^[MlLz\d\s-]+$/)
    expect(svg).not.toContain('Town')
    expect(map.labels.length).toBeGreaterThan(0)
    for (const label of map.labels) expect(label.name).not.toMatch(/[<>]/)
  })

  it('asks for few tiles at any size of area', () => {
    const wide = guideMapBounds(VENUE, guideOf({ lat: 41.3, lng: -81 }))!
    for (const area of [bounds, wide]) expect(tilesFor(area).length).toBeLessThanOrEqual(12)
  })

  it('names itself, keeps to four requests at a time, and takes tiles from one place', async () => {
    const seen: string[] = []
    let open = 0
    let most = 0
    const fake = (tileAt: string) => async (url: unknown, init?: RequestInit) => {
      seen.push(`${new Headers(init?.headers).get('user-agent')} ${String(url)}`)
      most = Math.max(most, ++open)
      await Promise.resolve()
      open--
      return String(url).endsWith('/planet')
        ? Response.json({ tiles: [tileAt] })
        : new Response(TILE)
    }
    await drawMap(bounds, {
      userAgent: 'test-site',
      fetch: fake('https://tiles.openfreemap.org/planet/v1/{z}/{x}/{y}.pbf') as typeof fetch,
    })
    expect(seen.length).toBe(tilesFor(bounds).length + 1)
    expect(seen.every((line) => line.startsWith('test-site https://tiles.openfreemap.org/'))).toBe(
      true,
    )
    expect(most).toBeLessThanOrEqual(4)

    await expect(
      drawMap(bounds, {
        userAgent: 'x',
        fetch: fake('https://example.com/{z}') as typeof fetch,
      }),
    ).rejects.toThrow()
    await expect(
      drawMap(bounds, {
        userAgent: 'x',
        fetch: (async () => new Response('', { status: 503 })) as typeof fetch,
      }),
    ).rejects.toThrow('503')
  })
})

describe('the sample wedding', () => {
  it('says where each place is kept, for a host that edits in place', () => {
    numberGuide(mayatheo.guide!, mayatheo.guideMap).forEach((places, s) =>
      places.forEach(({ item, field }, i) => {
        expect(field).toBe(`guide.sections[${s}].items[${i}]`)
        expect(mayatheo.guide!.sections[s]!.items[i]).toBe(item)
      }),
    )
  })

  it('keeps place photos off the home page, and every place photo is one of its photos', () => {
    const srcs = mayatheo.photos.map((photo) => photo.src)
    const used = [
      ...mayatheo.guide!.sections.flatMap((section) => section.items),
      ...mayatheo.travel.hotels,
    ].flatMap((item) => (item.photo ? [item.photo] : []))
    expect(mayatheo.travel.hotels.some((stay) => placePhoto(mayatheo, stay.photo))).toBe(true)
    expect(used.length).toBeGreaterThan(0)
    for (const src of used) {
      expect(srcs).toContain(src)
      expect(homePhotos(mayatheo).map((photo) => photo.src)).not.toContain(src)
    }
  })

  it('has maps drawn for the positions it lists', () => {
    expect(mayatheo.guideMap!.bounds).toEqual(
      guideMapBounds(mayatheo.venue.position, mayatheo.guide),
    )
    expect(mayatheo.travelMap!.bounds).toEqual(
      travelMapBounds(mayatheo.venue.position, mayatheo.travel),
    )
    expect(numberStays(mayatheo.travel, mayatheo.travelMap).every((stay) => stay.number)).toBe(true)
  })
})
