import { env } from 'cloudflare:test'
import { drizzle } from 'drizzle-orm/d1'
import { beforeEach, describe, expect, it } from 'vitest'

import * as schema from '../../../server/db/schema'
import {
  addressLines,
  atVenue,
  csvField,
  dayOf,
  guestErrorMessage,
  localDate,
  longestWord,
  looksLikeEmail,
  normalizeName,
  numbersSections,
  openingPhoto,
  rsvpDaysLeft,
  schedulePage,
  parseGuestImport,
  rsvpClosed,
  hashAdminToken,
  drawingPhotos,
  heroPhoto,
  homePhotos,
  photoTabs,
  platePhotos,
  reelPass,
  reelPhotos,
  sharePhotoSrc,
  weddingForHost,
} from '../shared/utils/wedding'
import {
  PHOTO_TABS,
  photoTabProblems,
  tabPhoto,
  withPhotoTab,
} from '../shared/utils/wedding-photo-tabs'
import type { WeddingConfig, WeddingPhoto } from '../shared/utils/wedding-types'
import {
  coupleNoticeMail,
  escapeMailHtml,
  reminderMail,
  rsvpConfirmationMail,
  weddingMailConfig,
} from '../server/utils/wedding-email'
import {
  createHouseholds,
  editHousehold,
  findByCode,
  findByName,
  householdsToRemind,
  listHouseholds,
  markReminded,
  RsvpError,
  saveAddress,
  saveRsvp,
  tallyEvents,
  toInvitation,
} from '../server/utils/wedding-store'
import { icsDate, icsText } from '../server/utils/wedding-ics'
import { weddings } from '../weddings'
import { mayatheo } from '../weddings/mayatheo'

const db = drizzle(env.DB, { schema })

const wedding: WeddingConfig = mayatheo
const other: WeddingConfig = { ...mayatheo, slug: 'other', hosts: ['other.example.com'] }

beforeEach(async () => {
  await db.delete(schema.weddingHouseholds)
})

async function seed(text: string, w: WeddingConfig = wedding) {
  const { households, errors } = parseGuestImport(
    text,
    w.events.map((e) => e.id),
  )
  expect(errors).toEqual([])
  await createHouseholds(db, w.slug, households)
}

describe('normalizeName', () => {
  it('ignores case, accents, punctuation and spacing', () => {
    expect(normalizeName("  José   O'Neil ")).toBe('jose oneil')
    expect(normalizeName('Mary-Kate SMITH')).toBe('mary kate smith')
  })
})

describe('weddingForHost', () => {
  it('maps a configured host and nothing else', () => {
    expect(weddingForHost('MayaTheo.example.com')?.slug).toBe('mayatheo')
    expect(weddingForHost('example.com')).toBeNull()
    expect(weddingForHost('evil-mayatheo.example.com')).toBeNull()
  })
})

describe('parseGuestImport', () => {
  it('reads households, plus-ones, emails and private events', () => {
    const { households, errors } = parseGuestImport(
      '# comment\nThe Okafors | Ada Okafor; Chidi Okafor | ada@example.com | brunch\nSam Lee | Sam Lee; + guest',
      ['ceremony', 'brunch'],
    )
    expect(errors).toEqual([])
    expect(households).toHaveLength(2)
    expect(households[0]).toMatchObject({
      label: 'The Okafors',
      email: 'ada@example.com',
      invitedEventIds: ['brunch'],
    })
    expect(households[1]?.guests[1]).toEqual({ first: '', last: '', isPlusOne: true, aliases: [] })
  })

  it('rejects bad lines with their line number', () => {
    const { errors } = parseGuestImport(
      'Only a label\nX | + guest\nY | Y Z | not-an-email\nZ | Z Z | | gala',
      ['ceremony'],
    )
    expect(errors).toEqual([
      'Line 1: needs a label and at least one guest',
      'Line 2: needs at least one named guest',
      'Line 3: "not-an-email" is not an email address',
      'Line 4: unknown event gala',
    ])
  })
})

describe('csvField', () => {
  it('quotes and defuses formulas', () => {
    expect(csvField('a,b')).toBe('"a,b"')
    expect(csvField('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`)
    expect(csvField(null)).toBe('')
  })
})

describe('longestWord', () => {
  it('counts letters between spaces and hyphens, never zero', () => {
    expect(longestWord('Maya Theo')).toBe(4)
    expect(longestWord('Anne-Sophie  Bartholomew')).toBe(11)
    expect(longestWord('Zoë')).toBe(3)
    expect(longestWord('')).toBe(1)
  })
})

describe('atVenue', () => {
  it('does not say "the The"', () => {
    expect(atVenue('Phipps Conservatory')).toBe('at the Phipps Conservatory')
    expect(atVenue('The Frick')).toBe('at The Frick')
    expect(atVenue('the Glasshouse ')).toBe('at the Glasshouse')
    expect(atVenue('Theater Row')).toBe('at the Theater Row')
  })
})

describe('the photos on the home page', () => {
  const photo = (src: string, extra: object = {}) => ({
    src,
    width: 800,
    height: 2400,
    alt: src,
    caption: src,
    ...extra,
  })
  const venue = [photo('/a.jpg'), photo('/b.jpg'), photo('/guide.jpg', { guideOnly: true })]
  const booth = [photo('/booth-1.jpg', { reel: true }), photo('/booth-2.jpg', { reel: true })]
  const looking = (layout: WeddingConfig['look']['layout'], photos = [...venue, ...booth]) => ({
    ...wedding,
    look: { ...wedding.look, layout },
    photos,
  })
  const srcs = (photos: { src: string }[]) => photos.map((p) => p.src)

  it('scrolls the marked ones in the reel, and keeps them off the plates', () => {
    const reel = looking('reel')
    expect(srcs(reelPhotos(reel))).toEqual(['/booth-1.jpg', '/booth-2.jpg'])
    expect(srcs(platePhotos(reel))).toEqual(['/a.jpg', '/b.jpg'])
    expect(heroPhoto(reel)).toBeNull()
  })

  it('scrolls every home photo when none is marked, and still sets them as plates', () => {
    const reel = looking('reel', venue)
    expect(srcs(reelPhotos(reel))).toEqual(['/a.jpg', '/b.jpg'])
    expect(srcs(platePhotos(reel))).toEqual(['/a.jpg', '/b.jpg'])
  })

  it('never shows a guide photo, and has no reel without photos', () => {
    expect(srcs(reelPhotos(looking('reel', [photo('/g.jpg', { guideOnly: true, reel: true })])))).toEqual([])
    expect(reelPhotos(looking('reel', []))).toEqual([])
  })

  it('repeats the reel to a pass wider than any window, each photo in its own shape', () => {
    const wide = photo('/wide.jpg', { width: 1920, height: 1282 })
    const pass = reelPass([...booth, wide])
    expect(pass.moving).toBe(true)
    expect(pass.tiles).toHaveLength(12)
    expect(srcs(pass.tiles.map((t) => t.photo)).slice(0, 4)).toEqual([
      '/booth-1.jpg',
      '/booth-2.jpg',
      '/wide.jpg',
      '/booth-1.jpg',
    ])
    // A strip three times as tall as it is wide is held to 3:4; a landscape photo keeps its own.
    expect(pass.tiles.slice(0, 3).map((t) => t.shape)).toEqual([0.75, 0.75, 1.498])
    expect(pass.span).toBeCloseTo(4 * (0.75 + 0.75 + 1.498), 1)
    expect(reelPass([...booth, ...booth, ...booth, ...booth, ...booth]).tiles).toHaveLength(20)
  })

  it('stands a single reel photo still across the band', () => {
    const pass = reelPass([booth[0]!])
    expect(pass.moving).toBe(false)
    expect(pass.tiles).toHaveLength(1)
  })

  it('scrolls the same photos on the cover as in the reel', () => {
    for (const photos of [[...venue, ...booth], venue, [], [booth[0]!]]) {
      expect(reelPhotos(looking('cover', photos))).toEqual(reelPhotos(looking('reel', photos)))
      expect(platePhotos(looking('cover', photos))).toEqual(platePhotos(looking('reel', photos)))
    }
    expect(heroPhoto(looking('cover'))).toBeNull()
  })

  it('puts the schedule on Details with the cover, and on its own page otherwise', () => {
    expect(schedulePage(looking('cover'))).toEqual({ label: 'Wedding Details', path: '/details' })
    for (const layout of ['formal', 'relaxed', 'spare', 'lush', 'reel'] as const) {
      expect(schedulePage(looking(layout)).path, layout).toBe('/schedule')
    }
  })

  it('numbers the sections in every layout but the cover', () => {
    for (const layout of ['formal', 'relaxed', 'spare', 'lush', 'reel'] as const) {
      expect(numbersSections(looking(layout)), layout).toBe(true)
    }
    expect(numbersSections(looking('cover'))).toBe(false)
  })

  it('treats a marked photo as any other in the other layouts', () => {
    expect(reelPhotos(looking('formal'))).toEqual([])
    expect(srcs(platePhotos(looking('formal')))).toEqual(srcs(homePhotos(looking('formal'))))
    expect(srcs(platePhotos(looking('relaxed')))).toEqual(['/b.jpg', '/booth-1.jpg', '/booth-2.jpg'])
  })

  it('sets a drawing on the paper in every layout, and never as a plate, the top photo or the reel', () => {
    const inn = photo('/inn.png', { drawing: true, reel: true })
    for (const layout of ['formal', 'relaxed', 'spare', 'lush', 'reel', 'cover'] as const) {
      const site = looking(layout, [inn, ...venue, ...booth])
      expect(srcs(drawingPhotos(site)), layout).toEqual(['/inn.png'])
      expect(srcs(platePhotos(site)), layout).not.toContain('/inn.png')
      expect(srcs(reelPhotos(site)), layout).not.toContain('/inn.png')
      expect(heroPhoto(site)?.src, layout).not.toBe('/inn.png')
    }
    expect(heroPhoto(looking('lush', [inn, ...venue]))?.src).toBe('/a.jpg')
    // Only a drawing: the reel has nothing to scroll, and is drawn as `formal`.
    expect(reelPhotos(looking('reel', [inn]))).toEqual([])
    expect(drawingPhotos(looking('formal', [{ ...inn, guideOnly: true }]))).toEqual([])
  })

  it('previews a link with the chosen picture, else a photograph before a drawing', () => {
    const inn = photo('/inn.png', { drawing: true })
    expect(sharePhotoSrc(looking('formal', [inn, ...venue]))).toBe('/a.jpg')
    expect(sharePhotoSrc(looking('formal', [inn]))).toBe('/inn.png')
    expect(sharePhotoSrc({ ...looking('formal', [inn, ...venue]), shareImage: '/inn.png' })).toBe('/inn.png')
    expect(sharePhotoSrc(looking('formal', []))).toBeUndefined()
  })
})

describe('a picture that opens a tab', () => {
  const photo = (src: string, extra: Partial<WeddingPhoto> = {}): WeddingPhoto => ({
    src,
    width: 1200,
    height: 800,
    alt: src,
    caption: src,
    ...extra,
  })
  const LAYOUTS = ['formal', 'relaxed', 'spare', 'lush', 'reel', 'cover'] as const
  const site = (photos: WeddingPhoto[], layout: WeddingConfig['look']['layout'] = 'cover') => ({
    ...wedding,
    look: { ...wedding.look, layout },
    photos,
  })
  const srcs = (photos: { src: string }[]) => photos.map((p) => p.src)

  it('leaves the home page, the venue and the reel in every layout, whatever else it is marked', () => {
    const photos = [
      photo('/view.jpg', { tab: 'nearby', reel: true }),
      photo('/inn.png', { tab: 'travel', drawing: true }),
      photo('/home.jpg'),
    ]
    for (const layout of LAYOUTS) {
      const w = site(photos, layout)
      expect(tabPhoto(w, 'nearby')?.src, layout).toBe('/view.jpg')
      expect(tabPhoto(w, 'travel')?.src, layout).toBe('/inn.png')
      expect(tabPhoto(w, 'faq'), layout).toBeUndefined()
      expect(srcs(homePhotos(w)), layout).toEqual(['/home.jpg'])
      const shown = [...platePhotos(w), ...drawingPhotos(w), ...reelPhotos(w), heroPhoto(w)]
      expect(new Set(shown.flatMap((p) => p?.src ?? [])), layout).toEqual(new Set(['/home.jpg']))
    }
  })

  it('opens the cover’s Details with the picture given it, else a drawing, else a plate', () => {
    const given = photo('/given.jpg', { tab: 'details' })
    const inn = photo('/inn.png', { drawing: true })
    const booth = photo('/booth.jpg', { reel: true })
    const plate = photo('/plate.jpg')
    const opens = (photos: WeddingPhoto[]) => openingPhoto(site(photos), 'details')?.src
    expect(opens([plate, inn, given])).toBe('/given.jpg')
    expect(opens([plate, inn])).toBe('/inn.png')
    expect(opens([booth, plate])).toBe('/plate.jpg')
    expect(opens([booth])).toBeUndefined()
    // Only there: the other tabs, and the other layouts, open with what they were given.
    expect(openingPhoto(site([plate, inn]), 'travel')).toBeUndefined()
    expect(openingPhoto(site([plate, inn], 'formal'), 'details')).toBeUndefined()
  })

  it('names the tabs as the site does, and keeps Details through a change of layout', () => {
    const labels = (w: WeddingConfig) => photoTabs(w).map((t) => t.label)
    expect(photoTabs(site([])).map((t) => t.tab)).toEqual([...PHOTO_TABS])
    expect(labels(site([]))).toEqual(['Wedding Details', 'Travel', 'Nearby', 'Registry', 'FAQ'])
    expect(labels(site([], 'formal'))[0]).toBe('Schedule')
    expect(labels({ ...site([]), guide: undefined })).not.toContain('Nearby')
  })

  it('never loses a picture: a missing tab or a second one leaves it on the home page', () => {
    const view = photo('/view.jpg', { tab: 'nearby' })
    const noGuide = { ...site([view]), guide: undefined }
    expect(tabPhoto(noGuide, 'nearby')).toBeUndefined()
    expect(srcs(homePhotos(noGuide))).toEqual(['/view.jpg'])
    const two = site([view, photo('/other.jpg', { tab: 'nearby' })])
    expect(tabPhoto(two, 'nearby')?.src).toBe('/view.jpg')
    expect(srcs(homePhotos(two))).toEqual(['/other.jpg'])
  })

  it('moves a tab to the photo it is given to, and puts the other back on the home page', () => {
    const photos = [photo('/a.jpg', { tab: 'faq' }), photo('/b.jpg'), photo('/c.jpg', { tab: 'travel' })]
    const moved = withPhotoTab(photos, '/b.jpg', 'faq')
    expect(moved.map((p) => p.tab)).toEqual([undefined, 'faq', 'travel'])
    expect(moved[0]).not.toHaveProperty('tab')
    expect(withPhotoTab(moved, '/c.jpg', null).map((p) => p.tab)).toEqual([undefined, 'faq', undefined])
    expect(withPhotoTab(photos, '/a.jpg', 'faq')).toEqual(photos)
  })

  it('says what is wrong with a config, and finds nothing wrong with this repo’s', () => {
    for (const w of Object.values(weddings)) expect(photoTabProblems(w.photos), w.slug).toEqual([])
    const wrong = [
      photo('/a.jpg', { tab: 'faq' }),
      photo('/b.jpg', { tab: 'faq' }),
      photo('/c.jpg', { tab: 'travel', guideOnly: true }),
      photo('/d.jpg', { tab: 'rsvp' as 'faq' }),
    ]
    const problems = photoTabProblems(wrong)
    expect(problems.map((p) => p.split(':')[0])).toEqual(['/b.jpg', '/c.jpg', '/d.jpg'])
  })

  it('does not change the link preview', () => {
    const photos = [photo('/inn.png', { drawing: true }), photo('/a.jpg'), photo('/b.jpg')]
    const placed = photos.map((p, i) => ({ ...p, tab: PHOTO_TABS[i] }))
    expect(sharePhotoSrc(site(placed))).toBe(sharePhotoSrc(site(photos)))
    expect(sharePhotoSrc(site(placed))).toBe('/a.jpg')
  })
})

describe('rsvpClosed', () => {
  it('closes after the deadline day ends in the wedding time zone', () => {
    const w = { ...wedding, rsvp: { ...wedding.rsvp, deadline: '2027-04-30' } }
    // 11pm in New York on the deadline is already May 1 in UTC.
    expect(rsvpClosed(w, new Date('2027-05-01T03:00:00Z'))).toBe(false)
    expect(rsvpClosed(w, new Date('2027-05-01T05:00:00Z'))).toBe(true)
  })
})

describe('hashAdminToken', () => {
  it('matches a known digest', async () => {
    expect(await hashAdminToken('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    )
  })
})

describe('lookup', () => {
  it('needs an exact full name and stays inside one wedding', async () => {
    await seed('The Okafors | Ada Okafor; Chidi Okafor')
    await seed('Other Okafors | Ada Okafor', other)
    expect(await findByName(db, wedding.slug, 'ada okafor')).toHaveLength(1)
    expect(await findByName(db, wedding.slug, 'Okafor')).toHaveLength(0)
    expect(await findByName(db, wedding.slug, 'Ada')).toHaveLength(0)
    const [found] = await findByName(db, other.slug, 'Ada Okafor')
    expect(found?.label).toBe('Other Okafors')
  })

  it('finds by code, case-insensitively, only in its own wedding', async () => {
    await seed('The Okafors | Ada Okafor')
    const [h] = await listHouseholds(db, wedding.slug)
    expect(h?.inviteCode).toMatch(/^[2-9A-HJKMNP-Z]{6}$/)
    expect((await findByCode(db, wedding.slug, h!.inviteCode.toLowerCase()))?.id).toBe(h!.id)
    expect(await findByCode(db, other.slug, h!.inviteCode)).toBeNull()
  })

  it('hides email and code in the guest view', async () => {
    await seed('The Okafors | Ada Okafor | ada@example.com')
    const [h] = await listHouseholds(db, wedding.slug)
    const view = toInvitation(wedding, h!)
    expect(view.household.email).toBeNull()
    expect(view.household.inviteCode).toBe('')
    expect(view.events.map((e) => e.id)).not.toContain('brunch')
  })
})

describe('saveRsvp', () => {
  async function household(line: string) {
    await seed(line)
    const [h] = await listHouseholds(db, wedding.slug)
    return h!
  }

  it('saves answers, names the plus-one, and replaces on resubmit', async () => {
    const h = await household('Sam Lee | Sam Lee; + guest')
    const [sam, plus] = h.guests
    await saveRsvp(db, wedding, h.id, {
      guests: [
        {
          id: sam!.id,
          events: [
            { eventId: 'ceremony', attending: true },
            { eventId: 'reception', attending: true, meal: 'Fish' },
          ],
        },
        {
          id: plus!.id,
          firstName: 'Jo',
          lastName: 'Park',
          events: [{ eventId: 'reception', attending: true, meal: 'Beef' }],
        },
      ],
      message: 'Cannot wait',
    })
    let [saved] = await listHouseholds(db, wedding.slug)
    expect(saved?.respondedAt).not.toBeNull()
    expect(saved?.guests[1]).toMatchObject({ firstName: 'Jo', lastName: 'Park' })
    expect(saved?.guests[0]?.responses.reception).toEqual({ attending: true, meal: 'Fish' })
    // The named plus-one can now be found by name.
    expect(await findByName(db, wedding.slug, 'Jo Park')).toHaveLength(1)

    await saveRsvp(db, wedding, h.id, {
      guests: [{ id: sam!.id, events: [{ eventId: 'reception', attending: false }] }],
    })
    ;[saved] = await listHouseholds(db, wedding.slug)
    expect(saved?.guests[0]?.responses).toEqual({ reception: { attending: false, meal: null } })

    const tally = tallyEvents(wedding, [saved!]).find((t) => t.eventId === 'reception')
    expect(tally).toMatchObject({ declined: 1, invited: 1 })
  })

  it('rejects events, guests and meals the invitation does not include', async () => {
    const h = await household('Sam Lee | Sam Lee')
    const sam = h.guests[0]!
    const attempt = (
      events: { eventId: string; attending: boolean; meal?: string }[],
      id = sam.id,
    ) => saveRsvp(db, wedding, h.id, { guests: [{ id, events }] })
    await expect(attempt([{ eventId: 'brunch', attending: true }])).rejects.toBeInstanceOf(
      RsvpError,
    )
    await expect(
      attempt([{ eventId: 'reception', attending: true, meal: 'Lobster' }]),
    ).rejects.toBeInstanceOf(RsvpError)
    await expect(attempt([], crypto.randomUUID())).rejects.toBeInstanceOf(RsvpError)
    await expect(saveRsvp(db, other, h.id, { guests: [] })).rejects.toBeInstanceOf(RsvpError)
  })

  it('requires a name for an attending plus-one', async () => {
    const h = await household('Sam Lee | Sam Lee; + guest')
    await expect(
      saveRsvp(db, wedding, h.id, {
        guests: [{ id: h.guests[1]!.id, events: [{ eventId: 'ceremony', attending: true }] }],
      }),
    ).rejects.toThrow('name')
  })
})

describe('aliases', () => {
  it('imports aliases and finds a guest by any of them', async () => {
    await seed('The Smiths | Robert Smith = Bob Smith = Robert Jones; Ann Smith')
    expect(await findByName(db, wedding.slug, 'Bob Smith')).toHaveLength(1)
    expect(await findByName(db, wedding.slug, 'robert jones')).toHaveLength(1)
    expect(await findByName(db, wedding.slug, 'Bob')).toHaveLength(0)
    const [h] = await listHouseholds(db, wedding.slug)
    expect(h?.guests[0]?.aliases).toEqual(['Bob Smith', 'Robert Jones'])
    // Never shown to a guest: a namesake lookup must not reveal maiden names.
    expect(toInvitation(wedding, h!).household.guests[0]?.aliases).toEqual([])
  })
})

describe('editHousehold', () => {
  it('renames, re-aliases, adds and removes guests, dropping removed answers', async () => {
    await seed('Lee | Sam Lee; Pat Lee')
    let [h] = await listHouseholds(db, wedding.slug)
    const [sam, pat] = h!.guests
    await saveRsvp(db, wedding, h!.id, {
      guests: [
        { id: sam!.id, events: [{ eventId: 'ceremony', attending: true }] },
        { id: pat!.id, events: [{ eventId: 'ceremony', attending: true }] },
      ],
    })
    const ok = await editHousehold(db, wedding.slug, h!.id, {
      label: 'The Lees',
      email: 'lee@example.com',
      invitedEventIds: ['brunch'],
      guests: [
        {
          id: sam!.id,
          firstName: 'Samuel',
          lastName: 'Lee',
          isPlusOne: false,
          aliases: ['Sam Lee'],
        },
        { firstName: '', lastName: '', isPlusOne: true, aliases: [] },
      ],
    })
    expect(ok).toBe(true)
    ;[h] = await listHouseholds(db, wedding.slug)
    expect(h).toMatchObject({
      label: 'The Lees',
      email: 'lee@example.com',
      invitedEventIds: ['brunch'],
    })
    expect(h?.guests.map((g) => [g.firstName, g.isPlusOne])).toEqual([
      ['Samuel', false],
      ['', true],
    ])
    expect(h?.guests[0]?.responses.ceremony?.attending).toBe(true)
    expect(await findByName(db, wedding.slug, 'Sam Lee')).toHaveLength(1)
    expect(await findByName(db, wedding.slug, 'Pat Lee')).toHaveLength(0)
    expect(await editHousehold(db, other.slug, h!.id, { ...h!, guests: [] })).toBe(false)
  })
})

describe('addresses', () => {
  const address = {
    line1: '1 Main St',
    line2: 'Apt 2',
    city: 'Albany',
    region: 'NY',
    postalCode: '12207',
    country: 'United States',
  }

  it('saves an address, shown back only to a code holder', async () => {
    await seed('Lee | Sam Lee')
    const [h] = await listHouseholds(db, wedding.slug)
    expect(await saveAddress(db, other.slug, h!.id, address)).toBe(false)
    expect(await saveAddress(db, wedding.slug, h!.id, address, 'sam@example.com')).toBe(true)
    const [saved] = await listHouseholds(db, wedding.slug)
    expect(saved?.mailingAddress).toEqual(address)
    expect(saved?.email).toBe('sam@example.com')
    expect(toInvitation(wedding, saved!).household.mailingAddress).toBeNull()
    expect(toInvitation(wedding, saved!, { revealAddress: true }).household.mailingAddress).toEqual(
      address,
    )
  })

  it('formats for an envelope', () => {
    expect(addressLines(address)).toEqual([
      '1 Main St',
      'Apt 2',
      'Albany, NY 12207',
      'United States',
    ])
    expect(addressLines(null)).toEqual([])
  })
})

describe('reminders', () => {
  it('targets households with an email that have not replied', async () => {
    await seed('A | Ann Able | a@example.com\nB | Bo Baker\nC | Cy Cole | c@example.com')
    const all = await listHouseholds(db, wedding.slug)
    const c = all.find((h) => h.label === 'C')!
    await saveRsvp(db, wedding, c.id, {
      guests: [{ id: c.guests[0]!.id, events: [{ eventId: 'ceremony', attending: true }] }],
    })
    const due = await householdsToRemind(db, wedding.slug)
    expect(due.map((h) => h.label)).toEqual(['A'])
    await markReminded(db, wedding.slug, [due[0]!.id])
    expect((await householdsToRemind(db, wedding.slug))[0]?.remindedAt).toBeInstanceOf(Date)
  })
})

describe('wedding email', () => {
  it("prefers the wedding settings and falls back to the host app's Resend", () => {
    expect(weddingMailConfig({})).toBeNull()
    expect(
      weddingMailConfig({ resend: { apiKey: 'k', from: 'Host App <hello@example.com>' } }),
    ).toEqual({ apiKey: 'k', address: 'hello@example.com' })
    expect(
      weddingMailConfig({
        resend: { apiKey: 'k', from: 'x@y.com' },
        wedding: { emailApiKey: 'w', emailFrom: 'hi@example.org' },
      }),
    ).toEqual({ apiKey: 'w', address: 'hi@example.org' })
  })

  it('confirms answers with an edit link, escaping guest input', async () => {
    await seed('<b>Lee</b> | Sam Lee | sam@example.com')
    const [h] = await listHouseholds(db, wedding.slug)
    await saveRsvp(db, wedding, h!.id, {
      guests: [
        {
          id: h!.guests[0]!.id,
          events: [{ eventId: 'reception', attending: true, meal: 'Fish' }],
        },
      ],
      message: '<script>alert(1)</script>',
    })
    const [saved] = await listHouseholds(db, wedding.slug)
    const mail = rsvpConfirmationMail(wedding, saved!, 'https://mayatheo.example.com', true)
    expect(mail?.to).toEqual(['sam@example.com'])
    expect(mail?.html).toContain(`/rsvp?code=${saved!.inviteCode}`)
    expect(mail?.html).toContain('Attending · Fish')
    expect(mail?.html).not.toContain('<b>Lee</b>')
    expect(mail?.text).toContain(`Change your answers: https://mayatheo.example.com/rsvp?code=`)

    expect(coupleNoticeMail(wedding, saved!, 'https://x', true)).toBeNull()
    const notice = coupleNoticeMail(
      { ...wedding, rsvp: { ...wedding.rsvp, notifyEmails: ['couple@example.com'] } },
      saved!,
      'https://x',
      true,
    )
    expect(notice?.subject).toBe('RSVP: <b>Lee</b>')
    expect(notice?.html).not.toContain('<script>')
    expect(reminderMail(wedding, { ...saved!, email: null }, 'https://x')).toBeNull()
    expect(escapeMailHtml(`"&'`)).toBe('&quot;&amp;&#39;')
  })
})

describe('song requests', () => {
  it('saves with the RSVP and clears when blanked', async () => {
    await seed('Lee | Sam Lee')
    const [h] = await listHouseholds(db, wedding.slug)
    const guests = [{ id: h!.guests[0]!.id, events: [{ eventId: 'ceremony', attending: true }] }]
    await saveRsvp(db, wedding, h!.id, { guests, songRequest: '  September  ' })
    expect((await listHouseholds(db, wedding.slug))[0]?.songRequest).toBe('September')
    await saveRsvp(db, wedding, h!.id, { guests, songRequest: '' })
    expect((await listHouseholds(db, wedding.slug))[0]?.songRequest).toBeNull()
  })
})

describe('what a guest is told', () => {
  const failed = (statusCode: number, message: string) => ({ statusCode, data: { message } })

  it('passes on a sentence the API wrote, and nothing else', () => {
    const closed = 'RSVPs have closed. Please email us.'
    expect(guestErrorMessage(failed(409, closed), 'Try again.')).toBe(closed)
    // A failed validation carries the validator's JSON; a 5xx, our own fault.
    expect(guestErrorMessage(failed(400, '[{"code":"invalid_format"}]'), 'Try again.')).toBe(
      'Try again.',
    )
    expect(guestErrorMessage(failed(500, 'D1_ERROR'), 'Try again.')).toBe('Try again.')
    expect(guestErrorMessage(failed(429, 'Too many requests'), 'Try again.')).toMatch(/^Too many/)
    expect(guestErrorMessage(new TypeError('Failed to fetch'), 'Try again.')).toBe('Try again.')
    expect(guestErrorMessage(null, 'Try again.')).toBe('Try again.')
  })

  it('catches a half-typed email', () => {
    expect(looksLikeEmail(' sam@example.com ')).toBe(true)
    for (const bad of ['sam@', 'sam@example', 'sam example.com', 'sam @example.com']) {
      expect(looksLikeEmail(bad), bad).toBe(false)
    }
  })
})

describe('dates', () => {
  it('reads the calendar date in the wedding time zone', () => {
    expect(localDate('America/New_York', '2027-06-13T02:00:00Z')).toBe('2027-06-12')
  })

  it('counts days left to RSVP and stops after the deadline', () => {
    const w = { ...wedding, rsvp: { ...wedding.rsvp, deadline: '2027-04-30' } }
    expect(rsvpDaysLeft(w, new Date('2027-04-16T16:00:00Z'))).toBe(14)
    expect(rsvpDaysLeft(w, new Date('2027-05-01T03:00:00Z'))).toBe(0)
    expect(rsvpDaysLeft(w, new Date('2027-05-01T16:00:00Z'))).toBeNull()
    expect(rsvpDaysLeft({ ...w, rsvp: { ...w.rsvp, deadline: null } })).toBeNull()
  })

  it('is day-of only across the wedding weekend, pointing at the next event', () => {
    // mayatheo: welcome Fri 7pm, ceremony + reception Sat, brunch is private.
    expect(dayOf(wedding, new Date('2027-06-10T16:00:00Z'))).toBeNull()
    const friday = dayOf(wedding, new Date('2027-06-11T20:00:00Z'))
    expect(friday?.today.map((e) => e.id)).toEqual(['welcome'])
    expect(friday?.next?.id).toBe('welcome')
    const saturday = dayOf(wedding, new Date('2027-06-12T22:30:00Z'))
    expect(saturday?.today.map((e) => e.id)).toEqual(['ceremony', 'reception'])
    expect(saturday?.next?.id).toBe('reception')
    // Late Saturday night, after the reception: still the weekend, nothing next.
    expect(dayOf(wedding, new Date('2027-06-13T03:30:00Z'))?.next).toBeNull()
    expect(dayOf(wedding, new Date('2027-06-14T16:00:00Z'))).toBeNull()
  })
})

describe('ics', () => {
  it('formats UTC dates and escapes text', () => {
    expect(icsDate('2027-06-12T17:30:00-04:00')).toBe('20270612T213000Z')
    expect(icsText('Maya, Theo; \\ party\nnight')).toBe('Maya\\, Theo\\; \\\\ party\\nnight')
  })
})
