// Draws the Nearby and Travel maps into `<slug>.map.ts`, and the journey's into
// `<slug>.journey-map.ts`, for a wedding kept as a file: `bun run map <slug>`, or
// `bun run map <slug> journey` for the journey's alone. Run it again after changing a
// position. README.md › The maps.
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { drawMap, JOURNEY_DRAWING } from '../layers/wedding/server/utils/wedding-map-draw'
import { weddingBySlug } from '../layers/wedding/shared/utils/wedding'
import { journeyDrawings, journeyToWedding } from '../layers/wedding/shared/utils/wedding-journey'
import {
  guideMapBounds,
  numberGuide,
  numberStays,
  travelMapBounds,
  type MapBounds,
  type NumberedItem,
} from '../layers/wedding/shared/utils/wedding-map'
import type { WeddingMap } from '../layers/wedding/shared/utils/wedding-types'

const slug = process.argv[2] ?? ''
const only = process.argv[3]
const wedding = weddingBySlug(slug)
if (!wedding) throw new Error(`No wedding called "${slug}" in layers/wedding/weddings`)

const wanted = [
  {
    name: 'guideMap',
    file: 'nearby-map.svg',
    bounds: guideMapBounds(wedding.venue.position, wedding.guide),
    places: (map: WeddingMap) => (wedding.guide ? numberGuide(wedding.guide, map).flat() : []),
  },
  {
    name: 'travelMap',
    file: 'travel-map.svg',
    bounds: travelMapBounds(wedding.venue.position, wedding.travel),
    places: (map: WeddingMap) => numberStays(wedding.travel, map),
  },
]
  .filter((map): map is typeof map & { bounds: MapBounds } => !!map.bounds)
  .filter(() => only !== 'journey')
// The journey ends at the venue, so its drawings take the venue in.
const journeyAreas = wedding.journey
  ? journeyDrawings(journeyToWedding({ ...wedding, journey: wedding.journey }, '').journey)
  : []
if (!wanted.length && !journeyAreas.length) {
  throw new Error(
    'Give `venue` and at least one Nearby place or place to stay a `position`, or add a `journey`, first',
  )
}
// The tile service asks every caller to name itself.
const userAgent = process.env.MAP_USER_AGENT ?? 'nuxt-wedding-template'

const at = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url))
mkdirSync(at(`public/weddings/${slug}`), { recursive: true })
const written: string[] = []
for (const { name, file, bounds, places } of wanted) {
  const { svg, map } = await drawMap(bounds, { userAgent })
  const src = `/weddings/${slug}/${file}`
  const drawn: WeddingMap = { src, ...map }
  writeFileSync(at(`public${src}`), svg)
  written.push(`export const ${name}: WeddingMap = ${JSON.stringify(drawn, null, 2)}`)
  const entries: NumberedItem[] = places(drawn)
  const off = entries.filter((entry) => !entry.number).map((entry) => entry.item.name)
  console.warn(
    `Drew ${src} with ${entries.length - off.length} pins.${off.length ? ` Without one: ${off.join(', ')}.` : ''}`,
  )
}
const journeyMaps: WeddingMap[] = []
for (const [i, bounds] of journeyAreas.entries()) {
  const { svg, map } = await drawMap(bounds, {
    userAgent,
    ...(i === 0 ? JOURNEY_DRAWING.whole : JOURNEY_DRAWING.close),
  })
  const src = `/weddings/${slug}/journey-map-${i + 1}.svg`
  writeFileSync(at(`public${src}`), svg)
  journeyMaps.push({ src, ...map, labels: map.labels.filter((label) => label.kind === 'water') })
  console.warn(`Drew ${src}.`)
}
const header = `// Written by \`bun run map ${slug}\`. Do not edit.
import type { WeddingMap } from '../shared/utils/wedding-types'
`
if (written.length) {
  writeFileSync(at(`layers/wedding/weddings/${slug}.map.ts`), `${header}\n${written.join('\n\n')}\n`)
}
if (journeyMaps.length) {
  writeFileSync(
    at(`layers/wedding/weddings/${slug}.journey-map.ts`),
    `${header}\nexport const journeyMaps: WeddingMap[] = ${JSON.stringify(journeyMaps, null, 2)}\n`,
  )
}
