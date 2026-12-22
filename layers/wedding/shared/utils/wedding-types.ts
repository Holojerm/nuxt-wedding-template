// The shape of one wedding site. Everything a guest reads lives in a config
// file under layers/wedding/weddings/; only the guest list and RSVPs live in D1.
// SPEC.md › Content model explains the split.

import type { WeddingLook } from './wedding-look'
import type { HomeRowSlot, RowPage } from './wedding-photo-row'
import type { PhotoTab } from './wedding-photo-tabs'

export interface WeddingEvent {
  /** Stable id stored with every RSVP. Never rename one after invitations go out. */
  id: string
  name: string
  /** ISO 8601 with offset, e.g. `2027-06-12T17:30:00-04:00`. */
  startsAt: string
  endsAt: string
  venue: string
  address: string
  /** One line, e.g. "Black tie optional". */
  dress?: string
  description?: string
  /** Asks a meal choice on the RSVP. */
  meals?: string[]
  /** Shown to every guest. A private event is shown only to households invited to it. */
  isPublic: boolean
}

/** A place to stay, on the Travel page. */
export interface WeddingHotel extends WeddingPlace {
  address: string
  /** The booking page, or the place's own site. */
  url?: string
}

export interface WeddingRegistry {
  name: string
  url: string
  note?: string
}

export interface WeddingFaq {
  q: string
  a: string
}

export interface WeddingPhoto {
  /**
   * Root-relative path to a high-resolution master in the app's public/. The
   * edge resizes and re-encodes it per device (DESIGN.md › Imagery).
   */
  src: string
  /** Intrinsic size of `src`, so the browser reserves the space before it loads. */
  width: number
  height: number
  alt: string
  caption: string
  /** Required for anything the couple didn't shoot. Rendered under the caption. */
  credit?: { author: string; license: string; licenseUrl: string; sourceUrl: string; note?: string }
  /** Kept off the home page: shown only by the Nearby place or place to stay that names it. */
  guideOnly?: boolean
  /**
   * Scrolls in the band of photos at the top when the layout is `reel`, instead of standing as a
   * plate lower on the home page. With no photo marked, the reel shows every home page photo and the plates stay.
   */
  reel?: boolean
  /**
   * A drawing (dark lines on white or on a transparent background), not a photograph: set
   * unframed on the paper under "The venue", in the look's ink. Never a plate, the photo at the
   * top or in the reel, whatever else it is marked.
   */
  drawing?: boolean
  /**
   * Opens this tab, under its heading, instead of being on the home page or under "The venue"; it
   * never joins the reel, whatever else it is marked. One picture a tab. Unset, the home page has it.
   */
  tab?: PhotoTab
  /**
   * Stands over this word of the What, When and Where row of the `cover` layout, and is shown
   * nowhere else. One picture a word, and not one that opens a tab. The row appears once one word
   * has a picture, on the home page or where `rowPage` says. Every other layout ignores this and
   * shows the picture in its usual place.
   */
  homeRow?: HomeRowSlot
}

/** Decimal degrees, WGS 84: what every map site shows for a place. */
export interface WeddingPosition {
  lat: number
  lng: number
}

/** One row on the Nearby or Travel page, with a numbered pin on that page's map. */
export interface WeddingPlace {
  name: string
  note?: string
  /**
   * Where it is, as a guest would say it: a town, a time from the venue, or both
   * ("Oakland, 5 min on foot"). A time is a real trip's, never a straight line's.
   */
  area?: string
  address?: string
  url?: string
  /** The `src` of one of the wedding's `photos`. */
  photo?: string
  /** Puts a numbered pin on the page's map. */
  position?: WeddingPosition
}

export interface WeddingGuideItem extends WeddingPlace {
  note: string
}

export interface WeddingGuideSection {
  title: string
  items: WeddingGuideItem[]
}

/**
 * The drawing behind the Nearby or Travel map, made once by server/utils/wedding-map-draw.ts.
 * Pins are not in it: the page places them from the venue's and places' positions.
 */
export interface WeddingMap {
  /** Root-relative path to the SVG, on the site's own origin. */
  src: string
  width: number
  height: number
  bounds: { north: number; south: number; east: number; west: number }
  /** Names to write on it, most important first; x and y are shares of the width and height. */
  labels: { name: string; x: number; y: number; kind: 'place' | 'water' }[]
}

/** A place on the home page's map of the couple's years together. */
export interface JourneyPlace {
  /** As a friend would say it: a town or a neighbourhood, never a street. */
  name: string
  position: WeddingPosition
}

/** One stretch of the couple's years together: where each of them was. */
export interface JourneyStop {
  /** As the couple write it: "2017", "2018–2020". */
  years: string
  /** Where the first of the couple (`couple.first`) was. */
  first: JourneyPlace
  /** Where the second was, when they lived apart. Left out, both were at `first`. */
  second?: JourneyPlace
  /** Up to three short lines of the couple's own, such as "Theo: law school". */
  lines?: string[]
}

/** A drawing of one of the couple alone, full length: dark lines on white or transparent. */
export interface JourneyFigure {
  src: string
  width: number
  height: number
}

/**
 * The home page's map of the couple's years together: the stops down one side and a drawn map
 * beside them, where the two of them travel as a guest scrolls. DESIGN.md › The journey.
 */
export interface WeddingJourney {
  /** In order, oldest first. */
  stops: JourneyStop[]
  /** Each of them on the map. Without a figure, a disc with their initial. */
  figures?: { first?: JourneyFigure; second?: JourneyFigure }
  /**
   * The drawings behind it, made by `journeyDrawings()` and server/utils/wedding-map-draw.ts: the
   * whole route first, then closer ones where stops are near each other. Without them the map is
   * plain paper with the places on it.
   */
  maps?: WeddingMap[]
}

export interface MailingAddress {
  line1: string
  line2: string
  city: string
  region: string
  postalCode: string
  country: string
}

export interface WeddingConfig {
  slug: string
  /** Production hostnames that serve this wedding. */
  hosts: string[]
  couple: { first: string; second: string }
  /** How the names read together, e.g. "Maya & Theo". */
  title: string
  /** How it looks: palette, type, ornament, photo frame, layout. DESIGN.md › Looks. */
  look: WeddingLook
  /** The headline date, ISO `YYYY-MM-DD`. Null until the date is set. */
  date: string | null
  /** IANA zone the events happen in; dates render in it, not the guest's zone. */
  timeZone: string
  city: string
  venue: {
    name: string
    address: string
    mapsUrl: string
    url?: string
    /** Centers the Nearby and Travel maps. Without it there is neither. */
    position?: WeddingPosition
  }
  /** A line under the names on the home page. */
  tagline: string
  /**
   * A second, short line for the `cover` home page, under the photos, such as "Save the date!".
   * Left out or empty, nothing is shown; the other layouts ignore it.
   */
  announcement?: string
  /**
   * The page the `cover` layout's What, When and Where row is on: the home page unless this says
   * `details`, where it leads the page in place of the picture and the venue's name. It moves the
   * row and never makes one: that takes a photo with `homeRow`.
   */
  rowPage?: RowPage
  story: string[]
  /** Optional: where the couple lived, year by year, drawn as a map on the home page. */
  journey?: WeddingJourney
  events: WeddingEvent[]
  travel: { intro: string; hotels: WeddingHotel[]; gettingThere: string[] }
  registry: { intro: string; links: WeddingRegistry[] }
  faq: WeddingFaq[]
  photos: WeddingPhoto[]
  /** The link-preview image; defaults to the first home page photo. Root-relative. */
  shareImage?: string
  /** Optional "Nearby" page for out-of-town guests. */
  guide?: { intro: string; sections: WeddingGuideSection[] }
  /** The Nearby page's map. The page works without one. */
  guideMap?: WeddingMap
  /**
   * The Travel page's map of the venue and the places to stay, drawn apart from
   * the Nearby one because a stay is often farther out. The page works without one.
   */
  travelMap?: WeddingMap
  rsvp: {
    /** ISO `YYYY-MM-DD`. Responses close at the end of this day in `timeZone`. */
    deadline: string | null
    /** Shown on the RSVP page and in the FAQ. */
    contactEmail: string
    /** Who hears about each new or changed RSVP. Empty sends nothing. */
    notifyEmails: string[]
  }
  /**
   * Optional: a link where guests can write the couple a letter that opens
   * later, such as a Dear Mantel write link. The site prints it as a QR card
   * (`/qr-sheet?link=letters`); it never reads or stores a letter. Paste the
   * whole address, including anything after a `#`.
   */
  letters?: {
    url: string
    /** ISO `YYYY-MM-DD`: the day the letters open, printed on the card. */
    opensOn?: string
    /**
     * Also show the link on the home page and after a guest replies. Off by
     * default: anyone who can open the site can then write a letter.
     */
    showOnSite?: boolean
  }
  /** Optional links under the footer, such as a credit or a way to report the site. */
  footerLinks?: { label: string; url: string }[]
  /**
   * SHA-256 (hex) of the couple's admin token. The token itself lives in
   * a password manager; a hash of 32 random bytes is safe to commit. Empty disables /manage.
   */
  adminTokenSha256: string
  /** Marks copy that still needs the couple's real details. Shown as a banner on /manage. */
  placeholders: string[]
}

// ── Views the API returns ─────────────────────────────────────────────────

export interface GuestView {
  id: string
  firstName: string
  lastName: string
  isPlusOne: boolean
  dietary: string | null
  aliases: string[]
  responses: Record<string, { attending: boolean; meal: string | null }>
}

export interface HouseholdView {
  id: string
  label: string
  email: string | null
  inviteCode: string
  invitedEventIds: string[]
  message: string | null
  songRequest: string | null
  respondedAt: Date | string | null
  mailingAddress: MailingAddress | null
  addressUpdatedAt: Date | string | null
  remindedAt: Date | string | null
  guests: GuestView[]
}

/** What a guest sees after a lookup: their party and the events they may answer. */
export interface InvitationView {
  household: HouseholdView
  events: WeddingEvent[]
}
