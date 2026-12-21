import { describe, expect, it } from 'vitest'

import {
  drawingPhotos,
  heroPhoto,
  homePhotos,
  openingPhoto,
  platePhotos,
  reelPhotos,
  sharePhotoSrc,
} from '../shared/utils/wedding'
import { eventList, formatDateRange, homeRowColumns } from '../shared/utils/wedding-home-row'
import type { WeddingLayout } from '../shared/utils/wedding-look'
import {
  HOME_ROW_SLOTS,
  homeRowPhoto,
  photoRowProblems,
  rowPage,
  withPhotoInHomeRow,
} from '../shared/utils/wedding-photo-row'
import { tabPhoto, withPhotoTab } from '../shared/utils/wedding-photo-tabs'
import type { WeddingConfig, WeddingEvent, WeddingPhoto } from '../shared/utils/wedding-types'
import { weddings } from '../weddings'
import { mayatheo } from '../weddings/mayatheo'

const photo = (src: string, extra: Partial<WeddingPhoto> = {}): WeddingPhoto => ({
  src,
  width: 1200,
  height: 800,
  alt: src,
  caption: src,
  ...extra,
})
const heart = photo('/heart.png', { homeRow: 'when', drawing: true })
const site = (
  photos: WeddingPhoto[],
  layout: WeddingLayout = 'cover',
  extra: Partial<WeddingConfig> = {},
): WeddingConfig => ({ ...mayatheo, look: { ...mayatheo.look, layout }, photos, ...extra })
const srcs = (photos: { src: string }[]) => photos.map((p) => p.src)
const OTHERS = ['formal', 'relaxed', 'spare', 'lush', 'reel'] as const

describe('a picture in the home page’s row', () => {
  it('is shown there and nowhere else on the cover, whatever else it is marked', () => {
    const w = site([
      photo('/couple.jpg', { homeRow: 'what', reel: true }),
      heart,
      photo('/inn.png', { homeRow: 'where', tab: 'details' }),
      photo('/home.jpg'),
    ])
    expect(HOME_ROW_SLOTS.map((slot) => homeRowPhoto(w, slot)?.src)).toEqual([
      '/couple.jpg',
      '/heart.png',
      '/inn.png',
    ])
    expect(tabPhoto(w, 'details')).toBeUndefined()
    expect(openingPhoto(w, 'details')?.src).toBe('/home.jpg')
    expect(srcs(homePhotos(w))).toEqual(['/home.jpg'])
    const shown = [...platePhotos(w), ...drawingPhotos(w), ...reelPhotos(w), heroPhoto(w)]
    expect(new Set(shown.flatMap((p) => p?.src ?? []))).toEqual(new Set(['/home.jpg']))
  })

  it('keeps its usual place in every other layout, which have no row', () => {
    const marked = [heart, photo('/couple.jpg', { homeRow: 'what' }), photo('/home.jpg')]
    const plain = marked.map(({ homeRow: _row, ...rest }) => rest)
    for (const layout of OTHERS) {
      const [row, usual] = [site(marked, layout), site(plain, layout)]
      expect(homeRowColumns(row, 'home'), layout).toEqual([])
      expect(homeRowPhoto(row, 'when'), layout).toBeUndefined()
      for (const shown of [homePhotos, platePhotos, drawingPhotos, reelPhotos]) {
        expect(srcs(shown(row)), `${layout} ${shown.name}`).toEqual(srcs(shown(usual)))
      }
      expect(heroPhoto(row)?.src, layout).toBe(heroPhoto(usual)?.src)
    }
  })

  it('leaves a second picture for a word, and a place’s photo, where they were', () => {
    const two = site([heart, photo('/other.png', { homeRow: 'when' })])
    expect(homeRowPhoto(two, 'when')?.src).toBe('/heart.png')
    expect(srcs(homePhotos(two))).toEqual(['/other.png'])
    expect(homeRowColumns(site([{ ...heart, guideOnly: true }]), 'home')).toEqual([])
  })

  it('takes a word from the picture that had it, and leaves its tab and the reel', () => {
    const photos = [heart, photo('/b.jpg', { tab: 'faq', reel: true }), photo('/c.jpg', { homeRow: 'what' })]
    const moved = withPhotoInHomeRow(photos, '/b.jpg', 'when')
    expect(moved.map((p) => p.homeRow)).toEqual([undefined, 'when', 'what'])
    expect(moved[0]).not.toHaveProperty('homeRow')
    expect(moved[0]).toMatchObject({ drawing: true })
    expect(moved[1]).not.toHaveProperty('tab')
    expect(moved[1]).not.toHaveProperty('reel')
    expect(withPhotoInHomeRow(moved, '/b.jpg', 'when')).toEqual(moved)
  })

  it('leaves the row for a tab or its usual place', () => {
    const [onTab] = withPhotoTab([heart], heart.src, 'travel')
    expect(onTab).toMatchObject({ tab: 'travel', drawing: true })
    expect(onTab).not.toHaveProperty('homeRow')
    const [back] = withPhotoTab([heart], heart.src, null)
    expect(back).not.toHaveProperty('homeRow')
    // Another picture's move does not touch it.
    expect(withPhotoTab([heart, photo('/b.jpg')], '/b.jpg', 'travel')[0]).toEqual(heart)
  })

  it('says what is wrong with a config, and finds nothing wrong with this repo’s', () => {
    for (const w of Object.values(weddings)) expect(photoRowProblems(w.photos), w.slug).toEqual([])
    const problems = photoRowProblems([
      heart,
      photo('/b.jpg', { homeRow: 'when' }),
      photo('/c.jpg', { homeRow: 'what', guideOnly: true }),
      photo('/d.jpg', { homeRow: 'who' as 'what' }),
      photo('/e.jpg', { homeRow: 'where', tab: 'travel' }),
    ])
    expect(problems.map((p) => p.split(':')[0])).toEqual(['/b.jpg', '/c.jpg', '/d.jpg', '/e.jpg'])
  })

  it('does not change the link preview', () => {
    const photos = [photo('/a.jpg'), photo('/b.jpg')]
    expect(sharePhotoSrc(site(withPhotoInHomeRow(photos, '/a.jpg', 'what')))).toBe('/a.jpg')
  })
})

describe('the page the row is on', () => {
  const inn = photo('/inn.jpg', { tab: 'details' })
  const photos = [heart, inn, photo('/home.jpg')]
  const pages = (w: WeddingConfig) => [homeRowColumns(w, 'home').length, homeRowColumns(w, 'details').length]

  it('is the home page unless the couple say otherwise, and only ever one', () => {
    expect(rowPage(site(photos))).toBe('home')
    expect(pages(site(photos))).toEqual([3, 0])
    expect(pages(site(photos, 'cover', { rowPage: 'home' }))).toEqual([3, 0])
    const moved = site(photos, 'cover', { rowPage: 'details' })
    expect(rowPage(moved)).toBe('details')
    expect(pages(moved)).toEqual([0, 3])
    expect(homeRowColumns(moved, 'details')).toEqual(homeRowColumns(site(photos), 'home'))
  })

  it('is no page without a picture over a word, or in another layout', () => {
    const empty = site([inn], 'cover', { rowPage: 'details' })
    expect(rowPage(empty)).toBeUndefined()
    expect(pages(empty)).toEqual([0, 0])
    for (const layout of OTHERS) {
      expect(pages(site(photos, layout, { rowPage: 'details' })), layout).toEqual([0, 0])
    }
  })

  it('does not send a picture back to the home page or the reel', () => {
    const [on, off] = [site(photos, 'cover', { rowPage: 'details' }), site(photos)]
    for (const w of [on, off]) {
      expect(srcs(homePhotos(w))).toEqual(['/home.jpg'])
      expect(srcs(reelPhotos(w))).toEqual(['/home.jpg'])
      expect(openingPhoto(w, 'details')?.src).toBe('/inn.jpg')
    }
  })
})

describe('the words of the row', () => {
  const event = (name: string, startsAt: string, extra: Partial<WeddingEvent> = {}): WeddingEvent => ({
    id: name,
    name,
    startsAt,
    endsAt: startsAt,
    venue: '',
    address: '',
    isPublic: true,
    ...extra,
  })
  const ceremony = event('Ceremony', '2027-06-12T13:00:00-04:00')
  const brunch = event('Brunch', '2027-06-12T14:00:00-04:00')
  const drinks = event('Welcome drinks', '2027-06-11T19:00:00-04:00')
  const lines = (extra: Partial<WeddingConfig>) =>
    Object.fromEntries(
      homeRowColumns(site([heart], 'cover', extra), 'home').map(({ slot, label, line }) => [
        slot,
        [label, line],
      ]),
    )

  it('come from the site’s facts, for all three once one has a picture', () => {
    const columns = homeRowColumns(
      site([heart], 'cover', { events: [brunch, ceremony], city: 'Hudson, New York' }),
      'home',
    )
    expect(columns.map(({ word, label, line, photo: picture }) => [word, label, line, picture?.src])).toEqual([
      ['What', 'The wedding of', 'Maya & Theo', undefined],
      ['When', 'Ceremony & brunch', 'June 12, 2027', '/heart.png'],
      ['Where', 'Phipps Conservatory', 'Hudson, New York', undefined],
    ])
    expect(homeRowColumns(site([photo('/a.jpg')]), 'home')).toEqual([])
  })

  it('give several days a name and their first and last dates', () => {
    expect(lines({ events: [ceremony, drinks] }).when).toEqual(['The weekend', 'June 11–12, 2027'])
    const wednesday = event('Lunch', '2027-06-16T12:00:00-04:00')
    const tuesday = event('Ceremony', '2027-06-15T12:00:00-04:00')
    expect(lines({ date: '2027-06-15', events: [tuesday, wednesday] }).when).toEqual([
      'The celebrations',
      'June 15–16, 2027',
    ])
  })

  it('do not give away a private event', () => {
    const hidden = { ...drinks, isPublic: false }
    expect(lines({ events: [hidden, ceremony, brunch] }).when).toEqual(['Ceremony & brunch', 'June 12, 2027'])
  })

  it('stay short, and say only what is known', () => {
    const at = (name: string, hour: number) => event(name, `2027-06-12T${hour}:00:00-04:00`)
    const four = [at('Ceremony', 13), at('Lunch', 14), at('Dancing', 15), at('Cake', 16)]
    expect(lines({ events: four }).when).toEqual(['The day', 'June 12, 2027'])
    const long = [at('Ceremony in the walled garden', 13), at('Champagne on the terrace', 14)]
    expect(lines({ events: long }).when?.[0]).toBe('The day')
    expect(lines({ events: [] }).when).toEqual(['The day', 'June 12, 2027'])
    expect(lines({ date: null, events: [ceremony] }).when).toEqual(['The day', 'Date to come'])
    // Only the welcome drinks are public, and they are not on the date beneath.
    expect(lines({ events: [drinks] }).when).toEqual(['The day', 'June 12, 2027'])
  })

  it('join event names as a sentence would', () => {
    expect(eventList([])).toBe('')
    expect(eventList(['Ceremony'])).toBe('Ceremony')
    expect(eventList(['Ceremony', 'Farewell Brunch'])).toBe('Ceremony & farewell brunch')
    expect(eventList(['Ceremony', 'Lunch', 'BBQ'])).toBe('Ceremony, lunch & BBQ')
    expect(eventList(['Ceremony', 'Dinner & dancing'])).toBe('Ceremony, dinner & dancing')
  })

  it('say a month or a year shared by two dates once', () => {
    expect(formatDateRange('2027-06-11', '2027-06-11')).toBe('June 11, 2027')
    expect(formatDateRange('2027-06-11', '2027-06-13')).toBe('June 11–13, 2027')
    expect(formatDateRange('2027-07-31', '2027-08-01')).toBe('July 31 – August 1, 2027')
    expect(formatDateRange('2027-12-31', '2028-01-01')).toBe('December 31, 2027 – January 1, 2028')
  })
})
