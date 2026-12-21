// Pure helpers shared by the pages and the API. No Nuxt or Nitro imports, so
// test/wedding.test.ts can call them directly.

import { weddings } from '../../weddings'
import { inHomeRow } from './wedding-photo-row'
import { opensTab, tabPhoto, type PhotoTab } from './wedding-photo-tabs'
import type { MailingAddress, WeddingConfig, WeddingEvent, WeddingPhoto } from './wedding-types'

export const WEDDING_DEV_COOKIE = 'wedding_dev'

export function weddingForHost(hostname: string): WeddingConfig | null {
  const host = hostname.toLowerCase().replace(/\.$/, '')
  return Object.values(weddings).find((w) => w.hosts.includes(host)) ?? null
}

export function weddingBySlug(slug: string | null | undefined): WeddingConfig | null {
  if (!slug) return null
  return Object.hasOwn(weddings, slug) ? (weddings[slug] ?? null) : null
}

/**
 * The comparison key for a guest name: case, accents, punctuation and runs of
 * whitespace all ignored, so "José O'Neil" matches "jose oneil".
 */
export function normalizeName(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/[\s-]+/g, ' ')
    .trim()
}

/** The photo the look's layout sets at the top of the home page, if it sets one there. */
export function heroPhoto(wedding: WeddingConfig): WeddingPhoto | null {
  const leads = wedding.look.layout === 'relaxed' || wedding.look.layout === 'lush'
  return (leads && photographs(wedding)[0]) || null
}

/** The home page photos that are photographs: every one but a drawing. */
function photographs(wedding: Pick<WeddingConfig, 'photos' | 'guide' | 'look'>): WeddingPhoto[] {
  return homePhotos(wedding).filter((photo) => !photo.drawing)
}

/** The drawings set on the paper under "The venue", in the look's ink. DESIGN.md › Imagery. */
export function drawingPhotos(wedding: Pick<WeddingConfig, 'photos' | 'guide' | 'look'>): WeddingPhoto[] {
  return homePhotos(wedding).filter((photo) => photo.drawing)
}

/**
 * The link preview's picture: the one the couple chose, else the first photograph, else a drawing.
 * One that opens a tab or stands in the row counts, so moving a picture there never
 * changes the preview.
 */
export function sharePhotoSrc(wedding: Pick<WeddingConfig, 'photos' | 'shareImage'>): string | undefined {
  const photos = wedding.photos.filter((photo) => !photo.guideOnly)
  return wedding.shareImage ?? (photos.find((photo) => !photo.drawing) ?? photos[0])?.src
}

/** Whether the look opens the home page on the band of photos. */
const hasReel = (wedding: Pick<WeddingConfig, 'look'>): boolean =>
  wedding.look.layout === 'reel' || wedding.look.layout === 'cover'

/**
 * The photos the `reel` and `cover` layouts scroll across their band: those marked `reel`, or every
 * home page photograph when none is. Never a drawing. Empty for any other layout. With none to show,
 * `reel` is drawn as `formal`, and `cover` writes its line on the paper.
 */
export function reelPhotos(wedding: Pick<WeddingConfig, 'photos' | 'guide' | 'look'>): WeddingPhoto[] {
  if (!hasReel(wedding)) return []
  const home = photographs(wedding)
  const marked = home.filter((photo) => photo.reel)
  return marked.length ? marked : home
}

/** Tiles in one pass of the reel: each is at least a tenth of the window wide, so a pass outruns it. */
const REEL_TILES = 12

/**
 * One pass of the `reel` band: its photos repeated to at least `REEL_TILES` tiles, each with the
 * shape it is drawn at (width over height, between 3:4 and 3:2, so a tall booth strip is cropped
 * to its middle rather than drawn as a sliver), and the pass's width in band heights, which sets
 * its speed. The band draws a pass twice and slides by one. A single photo is one still tile.
 */
export function reelPass(photos: WeddingPhoto[]): {
  tiles: { photo: WeddingPhoto; shape: number }[]
  span: number
  moving: boolean
} {
  const moving = photos.length > 1
  const repeats = moving ? Math.ceil(REEL_TILES / photos.length) : 1
  const tiles = Array.from({ length: repeats }, () => photos)
    .flat()
    .map((photo) => ({
      photo,
      shape: Math.round(Math.min(1.5, Math.max(0.75, photo.width / photo.height)) * 1000) / 1000,
    }))
  const span = Math.round(tiles.reduce((sum, tile) => sum + tile.shape, 0) * 100) / 100
  return { tiles, span, moving }
}

/** The photographs set as plates under "The venue": none twice, and none only for the reel. */
export function platePhotos(wedding: WeddingConfig): WeddingPhoto[] {
  const reel = hasReel(wedding)
  return photographs(wedding)
    .filter((photo) => !(reel && photo.reel))
    .slice(heroPhoto(wedding) ? 1 : 0)
}

/**
 * The page that holds the schedule: `cover` has one Details page for it and the venue, whose tab says
 * whose details they are, for a guest who lands on the site cold.
 */
export const schedulePage = (
  wedding: Pick<WeddingConfig, 'look'>,
): { label: string; path: '/details' | '/schedule' } =>
  wedding.look.layout === 'cover'
    ? { label: 'Wedding Details', path: '/details' }
    : { label: 'Schedule', path: '/schedule' }

/**
 * The picture at the top of a tab: the one given it. The `cover` layout's Details page opens on the
 * venue, so with none it takes one the other layouts set under "The venue": a drawing, else a plate.
 */
export function openingPhoto(wedding: WeddingConfig, tab: PhotoTab): WeddingPhoto | undefined {
  const given = tabPhoto(wedding, tab)
  if (given || tab !== 'details' || wedding.look.layout !== 'cover') return given
  return drawingPhotos(wedding)[0] ?? platePhotos(wedding)[0]
}

/** Whether sections are numbered like a catalogue's plates ("No. 02"). The `cover` is an invitation. */
export const numbersSections = (wedding: Pick<WeddingConfig, 'look'>): boolean =>
  wedding.look.layout !== 'cover'

/** The tabs this wedding's site has that a picture can open, by the names guests see. */
export const photoTabs = (
  wedding: Pick<WeddingConfig, 'look' | 'guide'>,
): { tab: PhotoTab; label: string }[] => [
  { tab: 'details', label: schedulePage(wedding).label },
  { tab: 'travel', label: 'Travel' },
  ...(wedding.guide ? [{ tab: 'nearby' as const, label: 'Nearby' }] : []),
  { tab: 'registry', label: 'Registry' },
  { tab: 'faq', label: 'FAQ' },
]

/** "at the Phipps Conservatory", but "at The Frick" rather than "at the The Frick". */
export const atVenue = (name: string): string =>
  /^the\s/i.test(name.trim()) ? `at ${name.trim()}` : `at the ${name.trim()}`

/** Events a household may see and answer: every public one, plus any it was invited to by id. */
export function eventsForHousehold(
  wedding: WeddingConfig,
  invitedEventIds: readonly string[],
): WeddingEvent[] {
  return wedding.events.filter((e) => e.isPublic || invitedEventIds.includes(e.id))
}

/**
 * The photos the home page and "The venue" show: every one that is not a place's, opens no tab and
 * does not stand in the `cover` layout's row, whichever page that is on.
 */
export function homePhotos(wedding: Pick<WeddingConfig, 'photos' | 'guide' | 'look'>): WeddingPhoto[] {
  return wedding.photos.filter(
    (photo) => !photo.guideOnly && !opensTab(wedding, photo) && !inHomeRow(wedding, photo),
  )
}

/** The photo a Nearby place or a place to stay names by its `src`. */
export function placePhoto(
  wedding: Pick<WeddingConfig, 'photos'>,
  src: string | undefined,
): WeddingPhoto | undefined {
  return src ? wedding.photos.find((photo) => photo.src === src) : undefined
}

/** The calendar date (`YYYY-MM-DD`) of an instant in a given time zone. */
export function localDate(timeZone: string, at: Date | string = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(at))
}

const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / 86_400_000

/** True once the deadline day has ended in the wedding's own time zone. */
export function rsvpClosed(wedding: WeddingConfig, now: Date = new Date()): boolean {
  const deadline = wedding.rsvp.deadline
  return deadline ? localDate(wedding.timeZone, now) > deadline : false
}

/** Whole days until the RSVP deadline (0 on the day itself), or null without one or once closed. */
export function rsvpDaysLeft(wedding: WeddingConfig, now: Date = new Date()): number | null {
  const deadline = wedding.rsvp.deadline
  if (!deadline) return null
  const left = dayNumber(deadline) - dayNumber(localDate(wedding.timeZone, now))
  return left >= 0 ? left : null
}

/**
 * During the wedding weekend (the first public event's day through the last's),
 * today's public events and the next one not yet over. Null on any other day.
 */
export function dayOf(
  wedding: WeddingConfig,
  now: Date = new Date(),
): { today: WeddingEvent[]; next: WeddingEvent | null } | null {
  // Spread-and-sort rather than toSorted(): older guests' iPhones predate it.
  const events = [...wedding.events.filter((e) => e.isPublic)].sort((a, b) =>
    a.startsAt.localeCompare(b.startsAt),
  )
  const first = events[0]
  const last = events.at(-1)
  if (!first || !last) return null
  const today = localDate(wedding.timeZone, now)
  if (today < localDate(wedding.timeZone, first.startsAt)) return null
  if (today > localDate(wedding.timeZone, last.endsAt)) return null
  const todays = events.filter((e) => localDate(wedding.timeZone, e.startsAt) === today)
  const next = todays.find((e) => new Date(e.endsAt).getTime() > now.getTime()) ?? null
  return { today: todays, next }
}

export function formatEventDay(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(iso))
}

export function formatEventTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso))
}

/** `YYYY-MM-DD` → "June 12, 2027" without a time-zone shift. */
export function formatPlainDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1)))
}

/** Letters in the longest unbreakable run, for sizing a heading to a phone (wedding.css, `wedding-fit`). */
export const longestWord = (text: string): number =>
  Math.max(1, ...text.split(/[\s-]+/).map((word) => [...word].length))

/** Enough to catch a slip of the thumb before sending; the server's check is stricter. */
export const looksLikeEmail = (s: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim())

/**
 * What to tell a guest when a request fails. A 4xx the API answers on purpose
 * carries a sentence written for them. A 400 is a failed validation, whose
 * message is the validator's own JSON, and a 5xx describes our fault, so both
 * get `fallback`.
 */
export function guestErrorMessage(error: unknown, fallback: string): string {
  const e = error as { statusCode?: number; data?: { message?: unknown } } | null
  const status = e?.statusCode ?? 0
  if (status === 429) return 'Too many tries. Wait a few minutes and try again.'
  if (status <= 400 || status >= 500) return fallback
  return typeof e?.data?.message === 'string' && e.data.message ? e.data.message : fallback
}

export interface ImportedHousehold {
  label: string
  email: string | null
  guests: { first: string; last: string; isPlusOne: boolean; aliases: string[] }[]
  invitedEventIds: string[]
}

/**
 * Parses the bulk-import box on /manage. One household per line:
 *
 *   Label | Guest One; Guest Two; + guest | email | event-id event-id
 *
 * Only the first two fields are required. "+ guest" (or "+1") adds an unnamed
 * plus-one slot the guest names when they RSVP. A guest's last word is their
 * last name; one-word names get an empty last name. Other names the lookup
 * should accept follow an "=": `Robert Smith = Bob Smith = Robert Jones`.
 */
export function parseGuestImport(
  text: string,
  knownEventIds: readonly string[],
): { households: ImportedHousehold[]; errors: string[] } {
  const households: ImportedHousehold[] = []
  const errors: string[] = []
  text.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim()
    if (!line || line.startsWith('#')) return
    const [label = '', guestField = '', email = '', events = ''] = line
      .split('|')
      .map((s) => s.trim())
    const lineNo = index + 1
    if (!label || !guestField) {
      errors.push(`Line ${lineNo}: needs a label and at least one guest`)
      return
    }
    const guests = guestField
      .split(';')
      .map((g) => g.trim())
      .filter(Boolean)
      .map((g) => {
        if (/^\+\s*(1|guest)$/i.test(g)) {
          return { first: '', last: '', isPlusOne: true, aliases: [] }
        }
        const [primary = '', ...aliases] = g.split('=').map((n) => n.trim())
        const { first, last } = splitName(primary)
        return { first, last, isPlusOne: false, aliases: aliases.filter(Boolean) }
      })
    if (!guests.some((g) => !g.isPlusOne)) {
      errors.push(`Line ${lineNo}: needs at least one named guest`)
      return
    }
    if (email && !looksLikeEmail(email)) {
      errors.push(`Line ${lineNo}: "${email}" is not an email address`)
      return
    }
    const invitedEventIds = events.split(/[\s,]+/).filter(Boolean)
    const unknown = invitedEventIds.filter((id) => !knownEventIds.includes(id))
    if (unknown.length) {
      errors.push(`Line ${lineNo}: unknown event ${unknown.join(', ')}`)
      return
    }
    households.push({ label, email: email || null, guests, invitedEventIds })
  })
  return { households, errors }
}

/** "Mary Kate Smith" → first "Mary Kate", last "Smith". */
export function splitName(full: string): { first: string; last: string } {
  const parts = full.trim().split(/\s+/).filter(Boolean)
  const last = parts.length > 1 ? (parts.pop() ?? '') : ''
  return { first: parts.join(' '), last }
}

export const EMPTY_ADDRESS: MailingAddress = {
  line1: '',
  line2: '',
  city: '',
  region: '',
  postalCode: '',
  country: '',
}

/** The address as it goes on an envelope, one line per entry. */
export function addressLines(a: MailingAddress | null | undefined): string[] {
  if (!a) return []
  const cityLine = [a.city, [a.region, a.postalCode].filter(Boolean).join(' ')]
    .filter(Boolean)
    .join(', ')
  return [a.line1, a.line2, cityLine, a.country].map((l) => l.trim()).filter(Boolean)
}

export async function hashAdminToken(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Escapes one CSV field per RFC 4180, and defuses spreadsheet formula injection. */
export function csvField(value: string | number | null | undefined): string {
  let text = value === null || value === undefined ? '' : String(value)
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}
