import { describe, expect, it } from 'vitest'

import css from '../app/assets/css/wedding.css?raw'
import config from '../nuxt.config.ts?raw'

// Every family named in wedding.css is loaded on every page of every wedding
// (DESIGN.md › Type), so a new one is a decision, not a side effect.
describe('the type voices', () => {
  const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(
    ([, selector, body]) => ({ selector: selector!.trim(), body: body! }),
  )

  it('load only the families DESIGN.md lists', () => {
    const families = rules.flatMap(({ body }) =>
      [...body.matchAll(/(?:font-family|--font-(?:display|sans)):\s*'([^']+)'/g)].map(([, f]) => f),
    )
    expect([...new Set(families)].sort()).toEqual([
      'Cormorant Garamond',
      'Figtree',
      'Fraunces',
      'Jost',
      'Libre Baskerville',
      'Wedding Ampersand',
    ])
  })

  // The module loads the first family of a `font-family` and no other, so Pinyon
  // Script, which stands behind the "&", has to be asked for in nuxt.config.ts.
  it('put the script’s own "&" before Pinyon Script, and load both', () => {
    const stacks = [...css.matchAll(/(?:font-family|--font-display): ([^;]*Pinyon[^;]*);/g)]
    expect(stacks.length).toBeGreaterThan(0)
    for (const [, stack] of stacks) expect(stack).toMatch(/^'Wedding Ampersand', 'Pinyon Script',/)

    const [ampersand, script] = config.split("name: 'Wedding Ampersand'")[1]!.split("name: 'Pinyon Script'")
    expect(ampersand).toContain('ampersand.woff2')
    expect(ampersand).toContain("unicodeRange: ['U+26']")
    expect(script).toMatch(/^[^}]*global: true/)
  })

  // Otherwise a long announcement on the cover would stay at full size on a phone.
  it('size the cover’s announcement by its length wherever they size the invitation line', () => {
    const sized = rules.filter(({ body }) => body.includes('--wedding-line-chars'))
    expect(sized.length).toBeGreaterThan(0)
    for (const { selector } of sized) {
      expect(selector).toContain('.wedding-reel-words')
      expect(selector).toContain('.wedding-cover-announcement')
    }
  })
})
