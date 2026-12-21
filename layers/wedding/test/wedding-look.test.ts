import { describe, expect, it } from 'vitest'

import {
  colorContrast,
  colorName,
  describeLook,
  isDarkPaper,
  lookContrasts,
  lookCss,
  lookEmailColors,
  lookProblems,
  LOOK_CHOICES,
  NAMED_PALETTES,
  paletteProblems,
  PRESET_LOOKS,
  type CustomPalette,
  type WeddingLook,
} from '../shared/utils/wedding-look'
import { weddings } from '../weddings'

const look = (palette: WeddingLook['palette']): WeddingLook => ({
  ...PRESET_LOOKS.catalogue,
  palette,
})
const ORCHARD: CustomPalette = {
  paper: '#f7f3e8',
  ink: '#2c2a1f',
  accent: '#6b2337',
  trim: '#8f9a63',
}
const MIDNIGHT: CustomPalette = {
  paper: '#131d33',
  ink: '#f4ecdc',
  accent: '#d9b46a',
  trim: '#b98f45',
}

// A seeded generator, so a failure can be run again.
function* palettes(count: number): Generator<CustomPalette> {
  let seed = 20261220
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
  const hex = (low: number, high: number) =>
    `#${[0, 1, 2]
      .map(() => Math.round(255 * (low + next() * (high - low))))
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')}`
  for (let i = 0; i < count; i++) {
    const dark = next() < 0.4
    yield {
      paper: dark ? hex(0, 0.4) : hex(0.6, 1),
      ink: dark ? hex(0.6, 1) : hex(0, 0.4),
      accent: hex(0, 1),
      trim: hex(0, 1),
    }
  }
}

describe('a couple’s own palette', () => {
  it('is accepted when every color can do its job', () => {
    expect(paletteProblems(ORCHARD)).toEqual([])
    expect(paletteProblems(MIDNIGHT)).toEqual([])
  })

  it('keeps every text pair at AA in any palette it accepts', () => {
    let accepted = 0
    for (const palette of palettes(6000)) {
      if (paletteProblems(palette).length) continue
      accepted++
      const low = lookContrasts(look(palette)).filter(({ ratio }) => ratio < 4.5)
      expect(low, JSON.stringify(palette)).toEqual([])
    }
    expect(accepted).toBeGreaterThan(500)
  })

  it('offers a nearest color that then passes', () => {
    let fixed = 0
    for (const palette of palettes(3000)) {
      // Each pass takes every suggestion, as an assistant would.
      let current = palette
      for (let pass = 0; pass < 4; pass++) {
        const problems = paletteProblems(current)
        if (!problems.length) break
        expect(problems.every(({ nearest }) => nearest)).toBe(true)
        for (const { field, nearest } of problems) current = { ...current, [field]: nearest }
      }
      expect(paletteProblems(current), JSON.stringify(palette)).toEqual([])
      fixed++
    }
    expect(fixed).toBe(3000)
  })

  it('refuses blush for words, and says it can be the trim', () => {
    const [problem, ...rest] = paletteProblems({ ...ORCHARD, accent: '#f4c2c2' })
    expect(rest).toEqual([])
    expect(problem).toMatchObject({ field: 'accent' })
    expect(problem!.message).toContain('too pale to read')
    expect(problem!.message).toContain('can still be the trim')
    expect(paletteProblems({ ...ORCHARD, trim: '#f4c2c2' })).toEqual([])
  })

  it('refuses faint ink, a middle-toned paper, and a trim that vanishes', () => {
    expect(paletteProblems({ ...ORCHARD, ink: '#8a8a80' })[0]).toMatchObject({ field: 'ink' })
    expect(paletteProblems({ ...ORCHARD, paper: '#808080' })[0]).toMatchObject({ field: 'paper' })
    expect(paletteProblems({ ...ORCHARD, trim: '#f5f1e6' })[0]).toMatchObject({ field: 'trim' })
  })
})

describe('lookCss', () => {
  it('writes only hex colors, whatever is in the look', () => {
    const css = lookCss({ ...look(ORCHARD), name: '</style><script>alert(1)</script>' })
    expect(css).not.toContain('script')
    const values = [...css.matchAll(/--[\w-]+:([^;}]+)/g)].map(([, value]) => value!)
    expect(values.length).toBeGreaterThan(30)
    for (const value of values) expect(value).toMatch(/^#[0-9a-f]{6}$/)
  })

  it('refuses a color that is not one', () => {
    expect(() => lookCss(look({ ...ORCHARD, paper: 'red;}body{display:none' }))).toThrow()
  })

  it('prints a dark look dark on white', () => {
    expect(isDarkPaper(MIDNIGHT)).toBe(true)
    const print = lookCss(look(MIDNIGHT)).split('@media print{')[1]!
    expect(print).toContain('--ui-bg:#ffffff')
  })

  it('leaves the named palettes’ own tokens to wedding.css', () => {
    expect(lookCss(PRESET_LOOKS.letterpress)).not.toContain('}:root{--ui-bg:')
    expect(lookCss(PRESET_LOOKS.letterpress).split('@media')[0]).toBe(
      ':root[data-wedding-palette]{--wedding-trim:#47563f}',
    )
  })
})

describe('the rest of a look', () => {
  it('keeps the named palettes readable in a filled block', () => {
    for (const palette of ['brick', 'ink-blue'] as const) {
      expect(lookContrasts(look(palette)).filter(({ ratio }) => ratio < 4.5)).toEqual([])
      expect(paletteProblems(NAMED_PALETTES[palette])).toEqual([])
    }
  })

  it('gives email a light page and a button white text can sit on', () => {
    for (const palette of [ORCHARD, MIDNIGHT]) {
      const colors = lookEmailColors(look(palette))
      expect(colorContrast(colors.primary, '#ffffff')).toBeGreaterThanOrEqual(4.5)
      expect(colorContrast(colors.text, colors.paper)).toBeGreaterThanOrEqual(7)
      expect(colorContrast(colors.muted, colors.card)).toBeGreaterThanOrEqual(4.5)
    }
    expect(lookEmailColors(PRESET_LOOKS.letterpress).primary).toBe('#204b7f')
  })

  it('says when a dark page opens on a light block, and what becomes of the ornament', () => {
    const dark = { paper: '#2e0f18', ink: '#f7ede6', accent: '#e8b4b8', trim: '#c9a24d' }
    const words = (palette: typeof dark) =>
      describeLook({ ...look(palette), ornament: 'stars', layout: 'lush' }).join(' ')
    expect(words(dark)).toContain('this block is light')
    expect(words(dark)).toMatch(/Gold would not show on it, so the ornament there is brownish mauve/)
    expect(words(ORCHARD)).not.toContain('this block is light')
  })

  it('describes itself in words', () => {
    const words = describeLook({ ...look(ORCHARD), type: 'italic', layout: 'lush' }).join(' ')
    expect(words).toContain('flowing italics')
    expect(words).toContain('#6b2337')
    expect(words).toContain('with cream lettering')
    expect(describeLook(look(MIDNIGHT)).join(' ')).toContain('prints dark on white')
  })

  it.each([
    ['#ffffff', 'white'],
    ['#f7f3e8', 'cream'],
    ['#f9f6f1', 'ivory'],
    ['#111212', 'near-black'],
    ['#6b2337', 'burgundy'],
    ['#131d33', 'very dark blue'],
    ['#1f3fd0', 'deep blue'],
    ['#2f5d3a', 'deep green'],
    ['#c9a24b', 'gold'],
    ['#f4c2c2', 'light pink'],
    // A blush page was called ivory, and the brick preset's accent terracotta.
    ['#f9eeea', 'very pale pink'],
    ['#f7ede6', 'cream'],
    ['#eef2f8', 'very pale blue'],
    ['#893925', 'brick red'],
    ['#c0512f', 'terracotta'],
    ['#332f2c', 'near-black'],
    ['#83595a', 'brownish mauve'],
    // Every dark ink with a cool tint was called blue-black, the green ones too.
    ['#232b22', 'green-black'],
    ['#1f2a24', 'green-black'],
    [NAMED_PALETTES['ink-blue'].ink, 'blue-black'],
    ['#26222f', 'aubergine-black'],
    ['#2f2329', 'plum-black'],
    ['#2b2a20', 'warm near-black'],
  ])('calls %s %s', (hex, name) => {
    expect(colorName(hex)).toBe(name)
  })

  it('names and describes every choice', () => {
    for (const preset of Object.values(PRESET_LOOKS)) {
      expect(lookProblems(preset)).toEqual([])
      const words = describeLook(preset).join(' ')
      expect(words).toContain(LOOK_CHOICES.type[preset.type])
      expect(words).toContain(LOOK_CHOICES.layout[preset.layout])
    }
    expect(describeLook(PRESET_LOOKS.keepsake).join(' ')).toMatch(/classic script.*endless row/)
  })

  it('says what the cover does with the home page, the tabs and the schedule', () => {
    const words = describeLook({ ...PRESET_LOOKS.keepsake, type: 'engraved', layout: 'cover' }).join(' ')
    expect(words).toMatch(/Type: .*classic script.*Libre Baskerville.*spaced capitals/)
    expect(words).toMatch(/Layout: .*tabs in a row underneath.*only a cover.*Wedding Details tab/)
  })

  it('holds for every wedding this repo serves', () => {
    for (const wedding of Object.values(weddings)) {
      expect(lookProblems(wedding.look)).toEqual([])
      expect(LOOK_CHOICES.type).toHaveProperty(wedding.look.type)
    }
  })
})
