// Draws the Nearby and Travel maps for a wedding kept as a file:
// `bun run map <slug>`. Run it again after changing a position. README.md › The maps.
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { drawMap } from '../layers/wedding/server/utils/wedding-map-draw'
import { weddingBySlug } from '../layers/wedding/shared/utils/wedding'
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
].filter((map): map is typeof map & { bounds: MapBounds } => !!map.bounds)
if (!wanted.length) {
  throw new Error('Give `venue` and at least one Nearby place or place to stay a `position` first')
}

const at = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url))
mkdirSync(at(`public/weddings/${slug}`), { recursive: true })
const written: string[] = []
for (const { name, file, bounds, places } of wanted) {
  // The tile service asks every caller to name itself.
  const { svg, map } = await drawMap(bounds, {
    userAgent: process.env.MAP_USER_AGENT ?? 'nuxt-wedding-template',
  })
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
writeFileSync(
  at(`layers/wedding/weddings/${slug}.map.ts`),
  `// Written by \`bun run map ${slug}\`. Do not edit.
import type { WeddingMap } from '../shared/utils/wedding-types'

${written.join('\n\n')}
`,
)
