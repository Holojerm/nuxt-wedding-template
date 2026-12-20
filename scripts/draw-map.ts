// Draws the Nearby map for a wedding kept as a file: `bun run map <slug>`.
// Run it again after changing a position. README.md › The Nearby map.
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { drawGuideMap } from '../layers/wedding/server/utils/wedding-map-draw'
import { weddingBySlug } from '../layers/wedding/shared/utils/wedding'
import { guideMapBounds, numberGuide } from '../layers/wedding/shared/utils/wedding-map'

const slug = process.argv[2] ?? ''
const wedding = weddingBySlug(slug)
if (!wedding) throw new Error(`No wedding called "${slug}" in layers/wedding/weddings`)
const bounds = guideMapBounds(wedding.venue.position, wedding.guide)
if (!wedding.guide || !bounds) {
  throw new Error('Give `venue` and at least one `guide` place a `position` first')
}

// The tile service asks every caller to name itself.
const { svg, map } = await drawGuideMap(bounds, {
  userAgent: process.env.MAP_USER_AGENT ?? 'nuxt-wedding-template',
})
const src = `/weddings/${slug}/nearby-map.svg`
const guideMap = { src, ...map }
const at = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url))
mkdirSync(at(`public/weddings/${slug}`), { recursive: true })
writeFileSync(at(`public${src}`), svg)
writeFileSync(
  at(`layers/wedding/weddings/${slug}.map.ts`),
  `// Written by \`bun run map ${slug}\`. Do not edit.
import type { WeddingGuideMap } from '../shared/utils/wedding-types'

export const guideMap: WeddingGuideMap = ${JSON.stringify(guideMap, null, 2)}
`,
)
const entries = numberGuide(wedding.guide, guideMap).flat()
const off = entries.filter((entry) => !entry.number).map((entry) => entry.item.name)
console.warn(
  `Drew ${src} with ${entries.length - off.length} pins.${off.length ? ` Without one: ${off.join(', ')}.` : ''}`,
)
