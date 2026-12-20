import { describe, expect, it } from 'vitest'

import {
  eventMapsLink,
  guideMapsLink,
  isAtVenue,
  mapsLink,
  textParts,
  venueMapsLink,
} from '../shared/utils/wedding-links'

const query = (url: string) => new URL(url).searchParams.get('q')

describe('mapsLink', () => {
  it('searches for the name and address together', () => {
    expect(query(mapsLink({ name: 'Elm Hall', address: '1 Elm St, Salem' }, 'Salem'))).toBe(
      'Elm Hall, 1 Elm St, Salem',
    )
  })

  it('adds the city only when the address leaves it out', () => {
    expect(query(mapsLink({ name: 'Inn', address: '12 Main Street' }, 'Salem'))).toBe(
      'Inn, 12 Main Street, Salem',
    )
    expect(query(mapsLink({ name: 'Inn', address: '12 Main Street Salem' }, 'Salem'))).toBe(
      'Inn, 12 Main Street Salem',
    )
    expect(query(mapsLink({ name: 'Elm Park' }, 'Salem'))).toBe('Elm Park, Salem')
  })

  it('leaves out a name that stands in for one, and keeps the query from breaking out', () => {
    expect(query(mapsLink({ name: 'To be announced', address: 'Oakland, Salem' }))).toBe(
      'Oakland, Salem',
    )
    expect(query(mapsLink({ name: 'Venue to come' }, 'Salem'))).toBe('Salem')
    expect(query(mapsLink({ name: 'A & B #1', address: 'x&y=z, Salem' }))).toBe(
      'A & B #1, x&y=z, Salem',
    )
  })
})

describe('venue links', () => {
  const venue = {
    name: 'The Elm Hall',
    address: '1 Elm St, Salem',
    mapsUrl: 'https://maps.app.goo.gl/abc',
  }
  const wedding = { venue, city: 'Salem' }

  it("uses the couple's own map link, unless it opens at nowhere", () => {
    expect(venueMapsLink(wedding)).toBe('https://maps.app.goo.gl/abc')
    const bare = { ...wedding, venue: { ...venue, mapsUrl: 'https://www.google.com/maps' } }
    expect(query(venueMapsLink(bare))).toBe('The Elm Hall, 1 Elm St, Salem')
  })

  it('knows the venue by its name, with or without a room', () => {
    for (const name of [
      'The Elm Hall',
      'Elm Hall, Ballroom',
      'Ballroom, Elm Hall',
      'elm hall (lawn)',
    ]) {
      expect(isAtVenue({ venue: name }, venue), name).toBe(true)
    }
    for (const name of ['Elm Hall Café', 'Old Elm Hall', 'The Porch', '']) {
      expect(isAtVenue({ venue: name }, venue), name).toBe(false)
    }
    expect(isAtVenue({ venue: '' }, { name: '' })).toBe(false)
  })

  it("sends an event at the venue to the couple's link and any other to a search", () => {
    expect(eventMapsLink(wedding, { venue: 'Elm Hall, Ballroom', address: '1 Elm St' })).toBe(
      venue.mapsUrl,
    )
    expect(query(eventMapsLink(wedding, { venue: 'The Porch', address: '2 Oak St' }))).toBe(
      'The Porch, 2 Oak St, Salem',
    )
  })
})

describe('guideMapsLink', () => {
  const position = { lat: 40.4344, lng: -79.9428 }

  it('searches for an address, with or without a position', () => {
    const plaza = { name: 'Schenley Plaza', address: '4100 Forbes Avenue' }
    for (const item of [plaza, { ...plaza, position }]) {
      expect(query(guideMapsLink(item, 'Pittsburgh')!)).toBe(
        'Schenley Plaza, 4100 Forbes Avenue, Pittsburgh',
      )
    }
  })

  it('opens at the position when there is no address', () => {
    expect(query(guideMapsLink({ name: 'Schenley Park', position }, 'Pittsburgh')!)).toBe(
      '40.4344,-79.9428',
    )
  })

  it('links nothing for a note that is not a place', () => {
    expect(guideMapsLink({ name: 'Sunset' }, 'Pittsburgh')).toBeNull()
    expect(guideMapsLink({ name: 'Sunset', address: ' ' }, 'Pittsburgh')).toBeNull()
  })
})

describe('textParts', () => {
  const links = (text: string) => textParts(text).filter((part) => part.href)

  it('leaves text with no address alone', () => {
    expect(textParts('Park on Elm St.')).toEqual([{ text: 'Park on Elm St.' }])
    expect(textParts('')).toEqual([])
  })

  it("links an address and leaves the sentence's punctuation out", () => {
    expect(textParts('See https://www.bus.example/times.')).toEqual([
      { text: 'See ' },
      { text: 'bus.example/times', href: 'https://www.bus.example/times' },
      { text: '.' },
    ])
    for (const end of [',', ';', '!', '?', '…', '’', "'", ').', '?!']) {
      expect(links(`Go https://bus.example/a${end} then`)[0]?.href).toBe('https://bus.example/a')
    }
  })

  it('keeps brackets that belong to the address', () => {
    expect(links('(https://wiki.example/Elm_(tree))')[0]?.href).toBe(
      'https://wiki.example/Elm_(tree)',
    )
  })

  it('shows a long address as its host, and links all of it', () => {
    const long = 'https://www.hotel.example/book?group=MAYA&arrive=2027-06-11&leave=2027-06-13'
    expect(links(`Book at ${long}`)).toEqual([{ text: 'hotel.example', href: long }])
  })

  it('links every address, and loses no text', () => {
    const text = 'https://a.example/ and https://b.example, or neither'
    expect(links(text).map((part) => part.text)).toEqual(['a.example', 'b.example'])
    expect(textParts(text).at(-1)).toEqual({ text: ', or neither' })
  })

  it('never links anything but a plain https address', () => {
    for (const text of [
      'http://a.example',
      'javascript:alert(1)',
      'data:text/html,hi',
      'www.a.example',
      'https://',
      'https://localhost/x',
      'https://bank.example@evil.example/',
      'https://bank.example:pw@evil.example/',
    ]) {
      expect(textParts(text), text).toEqual([{ text }])
    }
  })

  it('stops an address at a tag or a quote, which stay text', () => {
    const parts = textParts('<a href="https://a.example/x" onclick="y">z</a>')
    expect(parts.map((part) => part.text).join('')).toBe('<a href="a.example/x" onclick="y">z</a>')
    expect(parts.filter((part) => part.href).map((part) => part.href)).toEqual([
      'https://a.example/x',
    ])
  })
})
