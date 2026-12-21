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
      'EB Garamond',
      'Figtree',
      'Fraunces',
      'Jost',
      'Libre Baskerville',
      'Pinyon Script',
    ])
  })

  it('use EB Garamond for the script’s "&" and nothing else', () => {
    const users = rules.filter(({ body }) => body.includes('EB Garamond'))
    expect(users.map(({ selector }) => selector)).toEqual([
      ":root:is([data-wedding-type='handwritten'], [data-wedding-type='engraved']) .wedding-ampersand",
    ])
    expect(rules.filter(({ selector }) => selector.includes('wedding-ampersand'))).toEqual(users)
  })

  it('ship one character of it', () => {
    const family = config.slice(config.indexOf("name: 'EB Garamond'"))
    expect(family).toMatch(/weights: \[400\],\s+styles: \['normal'\]/)
    expect(family).toContain("glyphs: ['&']")
  })
})
