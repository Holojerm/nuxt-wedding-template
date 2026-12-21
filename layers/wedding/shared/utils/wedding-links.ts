// Where the places and web addresses a couple writes lead. Pure, like
// wedding.ts, so test/wedding-links.test.ts can call them directly.

import { normalizeName } from './wedding'
import type { WeddingConfig, WeddingEvent, WeddingPlace } from './wedding-types'

/** What stands in for a place not settled yet, which no map can find. */
const UNSETTLED = /\bto (?:come|be (?:announced|confirmed|decided|determined))$|^tb[acd]$/i

/**
 * A link that opens the phone's maps app at a place. `city` is added when the
 * address doesn't say where it is ("12 Main Street"), so it can't land in
 * another town.
 */
export function mapsLink(place: { name?: string; address?: string }, city = ''): string {
  const address = place.address?.trim() ?? ''
  const located = address.includes(',') || address.toLowerCase().includes(city.toLowerCase())
  const query = [place.name?.trim(), address, address && located ? '' : city.trim()]
    .filter((part): part is string => !!part && !UNSETTLED.test(part))
    .join(', ')
  return `https://maps.google.com/?q=${encodeURIComponent(query)}`
}

/** The couple's own map link, or a search for the venue while theirs opens the maps app at nowhere. */
export function venueMapsLink({ venue, city }: Pick<WeddingConfig, 'venue' | 'city'>): string {
  const bare = /^https:\/\/(?:www\.google\.com\/maps|maps\.google\.com|maps\.apple\.com)\/?$/i
  return bare.test(venue.mapsUrl) ? mapsLink(venue, city) : venue.mapsUrl
}

/** A place's name in the pieces it is written in ("Elm Hall, Ballroom"), each with its comparison key. */
export const placeParts = (place: string): { text: string; key: string }[] =>
  place
    .split(/[,;:()·–—/]|\s-\s/)
    .map((part) => ({ text: part.trim(), key: normalizeName(part).replace(/^the /, '') }))
    .filter(({ key }) => key)

/** True when the event is at the wedding's venue, in a room of it or not ("Elm Hall, Ballroom"). */
export function isAtVenue(
  event: Pick<WeddingEvent, 'venue'>,
  venue: Pick<WeddingConfig['venue'], 'name'>,
): boolean {
  const key = (place: string) => `|${placeParts(place).map((part) => part.key).join('|')}|`
  const name = key(venue.name)
  return name !== '||' && key(event.venue).includes(name)
}

export function eventMapsLink(
  wedding: Pick<WeddingConfig, 'venue' | 'city'>,
  event: Pick<WeddingEvent, 'venue' | 'address'>,
): string {
  return isAtVenue(event, wedding.venue)
    ? venueMapsLink(wedding)
    : mapsLink({ name: event.venue, address: event.address }, wedding.city)
}

/**
 * Where a place on the Nearby or Travel page leads. Without an address it opens
 * at the place's own position, as a search by name can land elsewhere. Null
 * with neither: the entry is a note ("Sunset"), not a place.
 */
export function placeMapsLink(
  item: Pick<WeddingPlace, 'name' | 'address' | 'position'>,
  city: string,
): string | null {
  if (item.address?.trim()) return mapsLink(item, city)
  if (!item.position) return null
  const { lat, lng } = item.position
  return `https://maps.google.com/?q=${lat},${lng}`
}

export interface TextPart {
  text: string
  /** Set when this part is a web address to link. */
  href?: string
}

/** Longer than this and an address is shown as its host alone. */
const LABEL_MAX = 32

/**
 * Splits text a couple wrote into plain runs and the `https://` addresses in
 * it, for WeddingText to render. Only https is ever linked, and an address that
 * carries a username ("https://bank.com@elsewhere.com") stays plain text, since
 * it reads as a site it doesn't lead to.
 */
export function textParts(text: string): TextPart[] {
  const parts: TextPart[] = []
  let plainFrom = 0
  for (const match of text.matchAll(/\bhttps:\/\/[^\s<>"“”«»]+/gi)) {
    const address = trimAddress(match[0])
    const url = webAddress(address)
    if (!url) continue
    if (match.index > plainFrom) parts.push({ text: text.slice(plainFrom, match.index) })
    parts.push({ text: addressLabel(url, address), href: url.href })
    plainFrom = match.index + address.length
  }
  if (plainFrom < text.length) parts.push({ text: text.slice(plainFrom) })
  return parts
}

/** Drops what belongs to the sentence: its full stop, a closing quote, the bracket around the address. */
function trimAddress(address: string): string {
  let end = address.length
  while (end > 0) {
    const last = address[end - 1]!
    const open = last === ')' ? '(' : last === ']' ? '[' : null
    const unmatched =
      open !== null &&
      address.slice(0, end).split(last).length > address.slice(0, end).split(open).length
    if (!unmatched && !/[.,;:!?…'’‘*]/.test(last)) break
    end--
  }
  return address.slice(0, end)
}

function webAddress(address: string): URL | null {
  // Caught rather than asked first: older guests' iPhones predate URL.canParse().
  try {
    const url = new URL(address)
    return url.hostname.includes('.') && !url.username && !url.password ? url : null
  } catch {
    return null
  }
}

function addressLabel(url: URL, address: string): string {
  const host = url.host.replace(/^www\./, '')
  // The path as typed, so an accented one doesn't turn into percent signs.
  const path = address.replace(/^https:\/\/[^/?#]*/i, '').replace(/\/$/, '')
  return host.length + path.length <= LABEL_MAX ? host + path : host
}
