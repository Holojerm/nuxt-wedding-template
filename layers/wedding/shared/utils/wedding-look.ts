// How one wedding looks: a small set of choices, the rules that keep every
// combination readable, and the CSS the engine writes from them. DESIGN.md ›
// Looks is the contract. Pure: no Nuxt or Nitro imports, so a host can validate
// and describe a look with the same code that draws it.
//
// Nothing a couple typed reaches a stylesheet. Colors are parsed to numbers and
// printed back as hex; everything else is a key into the tables below.

// ── The choices ───────────────────────────────────────────────────────────

/** Four colors, each `#rrggbb`. */
export interface CustomPalette {
  /** The page. */
  paper: string
  /** Text. At least 7:1 on the paper. */
  ink: string
  /** Buttons, links and the "and" between the names. At least 4.5:1 on the paper. */
  accent: string
  /** Ornament, rules, photo frames and card tints. Never used for words as it is. */
  trim: string
}

/** A hand-tuned palette by name, or the couple's own four colors. */
export type WeddingPalette = 'brick' | 'ink-blue' | CustomPalette

export type WeddingType =
  | 'bookish'
  | 'stationery'
  | 'italic'
  | 'marquee'
  | 'poster'
  | 'plain'
  | 'handwritten'
  | 'engraved'
export type WeddingOrnament =
  | 'none'
  | 'rules'
  | 'sprig'
  | 'deco'
  | 'scallop'
  | 'stars'
  | 'waves'
  | 'ribbon'

/** Whether the ornament draws its small mark at the heads of pages. `ribbon` only frames the schedule. */
export const hasOrnamentMark = (ornament: WeddingOrnament): boolean =>
  ornament !== 'none' && ornament !== 'ribbon'
export type WeddingFrame = 'mat' | 'plain' | 'arch' | 'print'
export type WeddingLayout = 'formal' | 'relaxed' | 'spare' | 'lush' | 'reel' | 'cover'

export interface WeddingLook {
  /** What the couple calls it. Never drawn on the site. */
  name?: string
  palette: WeddingPalette
  type: WeddingType
  ornament: WeddingOrnament
  frame: WeddingFrame
  layout: WeddingLayout
}

/** The named palettes' main colors, for anything that needs hex (email, a description). */
export const NAMED_PALETTES: Record<Extract<WeddingPalette, string>, CustomPalette> = {
  brick: { paper: '#f9f6f1', ink: '#332f2c', accent: '#893925', trim: '#395843' },
  'ink-blue': { paper: '#faf7ee', ink: '#2d3137', accent: '#204b7f', trim: '#47563f' },
}

/** Every choice with what it does to the page, in words a couple would use. */
export const LOOK_CHOICES = {
  palette: {
    brick: 'Ivory paper, near-black text, brick red with park green labels.',
    'ink-blue': 'Cream card stock, blue-black text, ink blue with sage labels.',
  },
  type: {
    bookish:
      'A fine, high-contrast old-style serif over a clean geometric sans. Formal, literary. Nearly square corners.',
    stationery:
      'A soft, warm serif over a friendly sans. Like a letterpress card. Gently rounded corners.',
    italic:
      'The fine old-style serif set in flowing italics. Romantic, and easier to read than the script.',
    marquee:
      'Widely spaced geometric capitals. Art deco, city hall, black tie, or modernist. Sharp corners.',
    poster:
      'A heavy, soft, rounded serif set tight and large. Warm, playful, a little 1970s. Round corners.',
    plain:
      'One clean sans for everything, in sentence case. Modern and calm, like a gallery or an architect.',
    handwritten:
      'The names and headings in a smooth, classic script, a formal roundhand like an engraved invitation, over a friendly sans for everything else. Elegant and romantic. Rounded corners.',
    engraved:
      'The names and headings in the same classic script as handwritten, with everything else in Libre Baskerville, a traditional book serif, and the tabs, dates and small labels in its spaced capitals. Like a printed invitation, and the most traditional of the set. Rounded corners.',
  },
  ornament: {
    none: 'No ornament: space and hairlines only.',
    rules: 'An engraved double rule with a small diamond. Classic stationery.',
    sprig: 'A drawn branch of small leaves. Gardens, vineyards, woods.',
    deco: 'A stepped fan. Art deco, theatres, grand hotels.',
    scallop: 'A row of scallops, which also edges the tinted bands. Playful, retro, sunny.',
    stars: 'A few four-pointed stars on a fine line. Winter, evening, the night sky.',
    waves: 'Loose hand-drawn waves. Coast, lakes, islands.',
    ribbon:
      'A hand-drawn ribbon tied in a bow at the top, in the accent color, around the schedule on the cover layout’s Wedding Details page. Nothing anywhere else: in the other layouts it is the same as none.',
  },
  frame: {
    mat: 'Each photo in a bordered mat with a plate number, like a museum catalogue.',
    plain: 'Photos edge to edge with nothing around them.',
    arch: 'Photos under a rounded arch with a fine line around it. Clips the top corners.',
    print: 'Photos as white-bordered prints, very slightly tilted.',
  },
  layout: {
    formal: 'Centered like an invitation, names stacked, quiet tinted cards.',
    relaxed:
      'Names at the left joined by an ampersand, with the first photo beside them, rounded cards, labels in ordinary sentence case.',
    spare: 'Very large names at the left, wide empty space, no tinted boxes: lines only.',
    lush: 'The top and the foot of the page are filled with the accent color and the first photo overlaps the edge. Centered, framed cards.',
    reel: 'A band of the couple’s photos (the ones marked for it, or else every home page photo) across the top of the home page, edge to edge and about half the screen tall, drifting slowly left to right in an endless row. The invitation line is written large in white straight across them, and the names, date and RSVP sit centered beneath. A button pauses the photos, and they stand still for anyone whose phone asks for less motion; a single photo fills the band and stays still. Without photos it is the formal layout.',
    cover: 'The names centered at the top of every page with the tabs in a row underneath. The home page is only a cover: the reel arrangement’s band of drifting photos with the invitation line across it, then the date and one RSVP button. In place of the date it can have a row of three pictures the couple choose, over the words What, When and Where, or that row can open the Wedding Details tab instead. A second short line of the couple’s own, such as “Save the date!”, can stand under the band in the accent color. Without photos the invitation line is written large on the paper instead. A Wedding Details tab takes the place of Schedule and reads like the invitation itself, down the center: one picture, the venue, the schedule and the story, if there is one. Links to the schedule page still work.',
  },
} as const satisfies {
  palette: Record<Extract<WeddingPalette, string>, string>
  type: Record<WeddingType, string>
  ornament: Record<WeddingOrnament, string>
  frame: Record<WeddingFrame, string>
  layout: Record<WeddingLayout, string>
}

/** Three finished looks to start from. DESIGN.md › Looks describes them. */
export const PRESET_LOOKS = {
  catalogue: {
    palette: 'brick',
    type: 'bookish',
    ornament: 'none',
    frame: 'mat',
    layout: 'formal',
  },
  letterpress: {
    palette: 'ink-blue',
    type: 'stationery',
    ornament: 'none',
    frame: 'mat',
    layout: 'formal',
  },
  keepsake: {
    palette: 'ink-blue',
    type: 'handwritten',
    ornament: 'none',
    frame: 'print',
    layout: 'reel',
  },
} as const satisfies Record<string, WeddingLook>

// ── Color ────────────────────────────────────────────────────────────────

type Triple = readonly [number, number, number]

const HEX = /^#[0-9a-f]{6}$/i
export const isHexColor = (value: string): boolean => HEX.test(value)

function rgb(hex: string): Triple {
  if (!isHexColor(hex)) throw new Error('A color must look like #1a2b3c')
  const n = Number.parseInt(hex.slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255]
}
const linear = (byte: number) => {
  const v = byte / 255
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}
const gamma = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)

/** Hex to OKLab. */
function lab(hex: string): Triple {
  const [r, g, b] = rgb(hex).map(linear) as unknown as Triple
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

function linearFromLab([L, a, b]: Triple): Triple {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

/** OKLab to hex, giving up chroma (never hue or lightness) when the screen cannot show it. */
function hexFromLab([L, a, b]: Triple): string {
  let keep = 1
  let out = linearFromLab([L, a, b])
  while (keep > 0 && out.some((v) => v < -0.0005 || v > 1.0005)) {
    keep -= 0.02
    out = linearFromLab([L, a * Math.max(keep, 0), b * Math.max(keep, 0)])
  }
  const bytes = out.map((v) => Math.round(gamma(Math.min(1, Math.max(0, v))) * 255))
  return `#${bytes.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

const withLightness = (hex: string, L: number) => {
  const [, a, b] = lab(hex)
  return hexFromLab([Math.min(1, Math.max(0, L)), a, b])
}
const mix = (from: string, to: string, amount: number) => {
  const [a, b] = [lab(from), lab(to)]
  return hexFromLab(a.map((v, i) => v + (b[i]! - v) * amount) as unknown as Triple)
}
/** Perceptual distance in OKLab: about 0.02 is just noticeable, 1 is black to white. */
const distance = (one: string, two: string) => {
  const [a, b] = [lab(one), lab(two)]
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
}

function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map(linear) as unknown as Triple
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** The WCAG contrast ratio of two hex colors, 1 to 21. */
export function colorContrast(one: string, two: string): number {
  const [a, b] = [luminance(one), luminance(two)]
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}
const worst = (color: string, surfaces: readonly string[]) =>
  Math.min(...surfaces.map((surface) => colorContrast(color, surface)))

// ── Tokens ────────────────────────────────────────────────────────────────

const AA = 4.5
/** Body copy is held above AA: the oldest guest, on the smallest phone (DESIGN.md › Principles). */
const INK_MIN = 7
/** How far the trim must sit from the paper before an ornament drawn in it can be seen. */
const TRIM_MIN = 0.08

/** `ink` faded toward `paper` as far as it can go while still clearing `target` on every surface. */
function faded(ink: string, paper: string, surfaces: readonly string[], target: number): string {
  for (let amount = 0.6; amount > 0; amount -= 0.02) {
    const color = mix(ink, paper, amount)
    if (worst(color, surfaces) >= target) return color
  }
  return ink
}

/** `color` moved in lightness, hue kept, until it clears `target`; null when it never does. */
function shifted(
  color: string,
  surfaces: readonly string[],
  target: number,
  darker: boolean,
): string | null {
  for (let L = lab(color)[0]; L >= 0 && L <= 1; L += darker ? -0.005 : 0.005) {
    const next = withLightness(color, L)
    if (worst(next, surfaces) >= target) return next
  }
  const end = darker ? '#000000' : '#ffffff'
  return worst(end, surfaces) >= target ? end : null
}

/** A card or band: the paper with a wash of the trim, close enough in lightness to keep text readable. */
function wash(paper: string, trim: string, ink: string): string {
  const gap = Math.abs(lab(trim)[0] - lab(paper)[0])
  const tinted = mix(paper, trim, gap > 0 ? Math.min(0.18, 0.045 / gap) : 0.18)
  return distance(tinted, paper) >= 0.018 ? tinted : mix(tinted, ink, 0.05)
}

const STATUS = { error: '#c4302b', success: '#3c7a4e', warning: '#9a6a13', info: '#2f6690' }

function screenTokens({ paper, ink, accent, trim }: CustomPalette) {
  const darker = luminance(ink) < luminance(paper)
  const card = wash(paper, trim, ink)
  const pressed = mix(card, ink, 0.07)
  const surfaces = [paper, card, pressed]
  // A status color is also printed on a 10% tint of itself (UAlert `subtle`).
  const status = (color: string) => {
    let out = shifted(color, surfaces, AA, darker) ?? ink
    const readable = () =>
      worst(out, [paper, card].flatMap((s) => [s, mix(s, out, 0.1)])) >= AA
    for (let i = 0; i < 60 && !readable(); i++) {
      out = withLightness(out, lab(out)[0] + (darker ? -0.01 : 0.01))
    }
    return readable() ? out : ink
  }
  return {
    '--ui-bg': paper,
    '--ui-bg-muted': card,
    '--ui-bg-elevated': card,
    '--ui-bg-accented': pressed,
    '--ui-bg-inverted': ink,
    '--ui-border': mix(paper, ink, 0.2),
    '--ui-border-muted': mix(paper, ink, 0.12),
    '--ui-border-accented': mix(paper, ink, 0.28),
    '--ui-border-inverted': ink,
    '--ui-text-highlighted': ink,
    '--ui-text': faded(ink, paper, surfaces, 9),
    '--ui-text-toned': faded(ink, paper, surfaces, 7),
    '--ui-text-muted': faded(ink, paper, surfaces, 5.4),
    '--ui-text-dimmed': faded(ink, paper, surfaces, 4.6),
    '--ui-text-inverted': paper,
    '--ui-primary': accent,
    '--ui-secondary': shifted(trim, surfaces, 4.8, darker) ?? ink,
    '--ui-error': status(STATUS.error),
    '--ui-success': status(STATUS.success),
    '--ui-warning': status(STATUS.warning),
    '--ui-info': status(STATUS.info),
    '--wedding-trim': trim,
  }
}

/** The same roles on a block filled with the accent: the `lush` layout's head and foot. */
function fieldTokens({ paper, accent, trim }: CustomPalette) {
  const lighter = luminance(paper) > luminance(accent)
  const card = [0.1, 0.06, 0.03, 0].map((t) => mix(accent, paper, t)).find((c) => colorContrast(paper, c) >= AA)
  const surfaces = [accent, card ?? accent]
  const visibleTrim = distance(trim, accent) >= 0.16 ? trim : mix(accent, paper, 0.6)
  return {
    '--ui-bg': accent,
    '--ui-bg-muted': card ?? accent,
    '--ui-bg-elevated': card ?? accent,
    '--ui-bg-accented': card ?? accent,
    '--ui-bg-inverted': paper,
    '--ui-border': mix(accent, paper, 0.35),
    '--ui-border-muted': mix(accent, paper, 0.25),
    '--ui-border-accented': mix(accent, paper, 0.5),
    '--ui-border-inverted': paper,
    '--ui-text-highlighted': paper,
    '--ui-text': paper,
    '--ui-text-toned': faded(paper, accent, surfaces, 6),
    '--ui-text-muted': faded(paper, accent, surfaces, 5),
    '--ui-text-dimmed': faded(paper, accent, surfaces, AA),
    '--ui-text-inverted': accent,
    '--ui-primary': paper,
    '--ui-secondary': shifted(visibleTrim, surfaces, AA, !lighter) ?? paper,
    '--wedding-trim': visibleTrim,
  }
}

/** Dark paper does not print; its text would. Paper is white on paper. */
const printPalette = (palette: CustomPalette): CustomPalette => ({
  paper: '#ffffff',
  ink: '#1c1b1a',
  accent: shifted(palette.accent, ['#ffffff', '#f1f1f1'], AA + 0.3, true) ?? '#1c1b1a',
  trim: shifted(palette.trim, ['#ffffff'], 2, true) ?? '#1c1b1a',
})

const hexPalette = (palette: WeddingPalette): CustomPalette =>
  typeof palette === 'string' ? NAMED_PALETTES[palette] : palette

export const isDarkPaper = (palette: WeddingPalette): boolean => {
  const { paper, ink } = hexPalette(palette)
  return luminance(paper) < luminance(ink)
}

const block = (selector: string, tokens: Record<string, string>) =>
  `${selector}{${Object.entries(tokens)
    .map(([name, value]) => `${name}:${value}`)
    .join(';')}}`

/**
 * The stylesheet for one look. A named palette's own tokens are in wedding.css,
 * so it needs only what the new layouts add.
 */
export function lookCss(look: WeddingLook): string {
  const root = ':root[data-wedding-palette]'
  const palette = hexPalette(look.palette)
  const field = `@media screen{${block(`${root} .wedding-field`, fieldTokens(palette))}}`
  if (typeof look.palette === 'string') {
    return block(root, { '--wedding-trim': palette.trim }) + field
  }
  const screen = block(root, screenTokens(palette))
  if (!isDarkPaper(palette)) return screen + field
  return `@media screen{${screen}${root}{color-scheme:dark}}@media print{${block(root, screenTokens(printPalette(palette)))}}${field}`
}

/** The colors a client that reads no CSS variables needs (wedding-email.ts). Always light. */
export function lookEmailColors(look: WeddingLook) {
  if (look.palette === 'brick') {
    return { primary: '#893925', paper: '#f9f6f1', card: '#f1eee7', text: '#332f2c', muted: '#665f5a', border: '#c9c3bc' }
  }
  if (look.palette === 'ink-blue') {
    return { primary: '#204b7f', paper: '#faf7ee', card: '#f2eee3', text: '#2d3137', muted: '#5c6167', border: '#c8c4b9' }
  }
  const t = screenTokens(isDarkPaper(look.palette) ? printPalette(look.palette) : look.palette)
  // The button's label is white in every client, so the accent has to carry it.
  const primary = shifted(t['--ui-primary'], ['#ffffff'], AA, true) ?? '#000000'
  return {
    primary,
    paper: t['--ui-bg'],
    card: t['--ui-bg-elevated'],
    text: t['--ui-text'],
    muted: t['--ui-text-muted'],
    border: t['--ui-border'],
  }
}

/** Every pair of text and background a look draws, with its measured ratio. Tests hold them all at AA. */
export function lookContrasts(look: WeddingLook): { pair: string; ratio: number }[] {
  const palette = hexPalette(look.palette)
  const pairs = (where: string, t: Record<string, string>, surfaces: string[], colors: string[]) => [
    ...colors.flatMap((color) =>
      surfaces.map((surface) => ({
        pair: `${where}: ${color} on ${surface}`,
        ratio: colorContrast(t[color]!, t[surface]!),
      })),
    ),
    ...['--ui-primary', '--ui-bg-inverted'].map((surface) => ({
      pair: `${where}: --ui-text-inverted on ${surface}`,
      ratio: colorContrast(t['--ui-text-inverted']!, t[surface]!),
    })),
  ]
  const text = ['highlighted', 'toned', 'muted', 'dimmed'].map((name) => `--ui-text-${name}`)
  const colors = [...text, '--ui-text', '--ui-primary', '--ui-secondary']
  const surfaces = ['--ui-bg', '--ui-bg-elevated']
  const status = ['--ui-error', '--ui-success', '--ui-warning', '--ui-info']
  const sets = [pairs('field', fieldTokens(palette), surfaces, colors)]
  if (typeof look.palette !== 'string') {
    sets.push(pairs('page', screenTokens(palette), surfaces, [...colors, ...status]))
    if (isDarkPaper(palette)) {
      sets.push(pairs('print', screenTokens(printPalette(palette)), surfaces, colors))
    }
  }
  return sets.flat()
}

// ── Validation ────────────────────────────────────────────────────────────

export interface LookProblem {
  field: keyof CustomPalette
  /** In plain words, with the nearest color that would pass. */
  message: string
  /** That color on its own, when there is one. */
  nearest: string | null
}

const ratio = (value: number) => `${(Math.floor(value * 10) / 10).toFixed(1)} to 1`

/**
 * Why four colors cannot be used together, or an empty list. Anything this
 * accepts is readable everywhere the engine puts it: test/wedding-look.test.ts
 * holds that over thousands of random palettes.
 */
export function paletteProblems(palette: CustomPalette): LookProblem[] {
  const { paper, ink, accent, trim } = palette
  const darker = luminance(ink) < luminance(paper)

  // Until the text reads on the paper there is no knowing which way to move the rest.
  if (colorContrast(ink, paper) < INK_MIN) {
    const nearest = shifted(ink, [paper], INK_MIN, luminance(paper) > 0.18)
    const said = `The ink ${ink} is too close to the paper ${paper}: ${ratio(colorContrast(ink, paper))}, and text needs at least 7 to 1 so every guest can read it.`
    if (nearest) return [{ field: 'ink', message: `${said} The nearest ink that works is ${nearest}.`, nearest }]
    const light = shifted(paper, ['#000000'], INK_MIN + 1, false)
    return [
      {
        field: 'paper',
        message: `The paper ${paper} is a middle tone, so neither dark nor pale text reads well on it. Use it as the trim, or lighten the paper to about ${light}.`,
        nearest: light,
      },
    ]
  }

  const problems: LookProblem[] = []
  if (distance(trim, paper) < TRIM_MIN) {
    const L = lab(paper)[0]
    const nearest = withLightness(trim, L + (darker ? -0.1 : 0.1))
    problems.push({
      field: 'trim',
      message: `The trim ${trim} cannot be told apart from the paper ${paper}, so ornament and rules drawn in it would disappear. A stronger one that works is ${nearest}.`,
      nearest,
    })
  }
  const card = wash(paper, trim, ink)
  const lowest = worst(accent, [paper, card])
  if (lowest < AA) {
    const nearest = shifted(accent, [paper, card], AA + 0.1, darker)
    problems.push({
      field: 'accent',
      message: `The accent ${accent} is too ${darker ? 'pale' : 'dark'} to read on the paper ${paper}: ${ratio(lowest)}, and links and buttons need at least 4.5 to 1. The nearest that works is ${nearest}. The color itself can still be the trim, which is never used for words.`,
      nearest,
    })
  }
  return problems
}

export const lookProblems = (look: WeddingLook): LookProblem[] =>
  typeof look.palette === 'string' ? [] : paletteProblems(look.palette)

// ── In words ──────────────────────────────────────────────────────────────

const HUES: [number, string][] = [
  [12, 'pink'],
  [32, 'red'],
  [50, 'terracotta'],
  [70, 'orange'],
  [95, 'gold'],
  [112, 'yellow'],
  [130, 'olive green'],
  [165, 'green'],
  [215, 'teal'],
  [275, 'blue'],
  [300, 'violet'],
  [330, 'purple'],
  [360, 'pink'],
]

/** A plain name for a color, close enough to say aloud: "deep green", "pale pink". */
export function colorName(hex: string): string {
  const [L, a, b] = lab(hex)
  const chroma = Math.hypot(a, b)
  const hue = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360
  const warm = hue > 20 && hue < 125
  const rosy = hue <= 48 || hue >= 330
  // A pale paper's tint is what people notice, so a blush page is not "ivory".
  if (L > 0.88 && chroma >= 0.008 && chroma < 0.028 && (rosy || hue > 125)) {
    return `very pale ${rosy ? 'pink' : hue <= 185 ? 'green' : hue <= 290 ? 'blue' : 'lilac'}`
  }
  if (chroma < 0.028) {
    if (L > 0.985 && chroma < 0.004) return 'white'
    if (L > 0.94) return chroma < 0.006 ? 'off-white' : warm ? (chroma > 0.014 ? 'cream' : 'ivory') : 'cool white'
    if (L < 0.33) {
      if (chroma < 0.008) return 'near-black'
      if (warm) return 'warm near-black'
      if (rosy) return 'plum-black'
      return hue <= 185 ? 'green-black' : hue <= 290 ? 'blue-black' : 'aubergine-black'
    }
    const tone = L > 0.8 ? 'pale' : L > 0.6 ? 'soft' : L > 0.42 ? 'mid' : 'dark'
    return `${tone} ${chroma < 0.008 ? 'gray' : warm ? 'warm gray' : 'cool gray'}`
  }
  const named = HUES.find(([end]) => hue <= end)![1]
  // The wedding colors that a hue and a lightness alone would misname.
  if ((hue <= 32 || hue >= 330) && L > 0.4 && L < 0.62 && chroma < 0.065) return 'brownish mauve'
  if (named === 'pink' && L < 0.5) return L < 0.28 ? 'very dark burgundy' : 'burgundy'
  if (hue > 32 && hue <= 42 && L > 0.3 && L < 0.52 && chroma >= 0.09) return 'brick red'
  const base = L > 0.74 && hue > 12 && hue <= 70 ? (hue <= 38 ? 'pink' : 'peach') : named
  const brownish = hue > 32 && hue < 95 && L < 0.58 && chroma < 0.11
  const muted = chroma < 0.065 && L > 0.4 && L < 0.85 ? 'muted ' : ''
  const tone = L > 0.88 ? 'pale ' : L > 0.74 ? 'light ' : L > 0.55 ? '' : L > 0.36 ? 'deep ' : 'very dark '
  return `${tone}${muted}${brownish ? 'brown' : base}`
}

const sentence = (words: string) => words[0]!.toUpperCase() + words.slice(1)
const article = (words: string) => (/^[aeiou]/.test(words) ? `an ${words}` : `a ${words}`)

/** The accent block of the `lush` layout: the first thing a guest sees, so its surprises are said. */
function describeField({ palette: chosen, ornament }: WeddingLook): string {
  const palette = hexPalette(chosen)
  const { paper, accent, trim } = palette
  const drawn = fieldTokens(palette)['--wedding-trim']
  return [
    `Here that is ${article(colorName(accent))} block with ${colorName(paper)} lettering.`,
    ...(luminance(accent) > luminance(paper)
      ? ['The page is dark but this block is light, and on the home page it fills the first screen.']
      : []),
    ...(drawn === trim || !hasOrnamentMark(ornament)
      ? []
      : [`${sentence(colorName(trim))} would not show on it, so the ornament there is ${colorName(drawn)}.`]),
  ].join(' ')
}

/** What a look does to the site, for someone who cannot see it. One sentence for each choice. */
export function describeLook(look: WeddingLook): string[] {
  const { paper, ink, accent, trim } = hexPalette(look.palette)
  const t = typeof look.palette === 'string' ? null : screenTokens(look.palette)
  const labels = t?.['--ui-secondary'] ?? trim
  const say = (hex: string) => `${colorName(hex)} (${hex})`
  return [
    `Colors: ${say(ink)} text on ${say(paper)} paper. Buttons, links and the "and" between the names are ${say(accent)}. Ornament and frames are ${say(trim)}${
      labels === trim ? '' : `, and the small labels are a readable shade of it, ${say(labels)}`
    }.`,
    ...(isDarkPaper(look.palette) ? ['The page is dark with light text. It prints dark on white.'] : []),
    `Type: ${LOOK_CHOICES.type[look.type]}`,
    `Ornament: ${LOOK_CHOICES.ornament[look.ornament]}`,
    `Photos: ${LOOK_CHOICES.frame[look.frame]}`,
    `Layout: ${LOOK_CHOICES.layout[look.layout]}${
      look.layout === 'lush' ? ` ${describeField(look)}` : ''
    }`,
    `Contrast: text is ${ratio(colorContrast(ink, paper))} on the paper and the accent ${ratio(colorContrast(accent, paper))}. The accessibility minimum is 4.5 to 1.`,
  ]
}
