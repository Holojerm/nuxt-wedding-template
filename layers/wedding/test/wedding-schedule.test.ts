import { describe, expect, it } from 'vitest'

import { placeBesideVenue, scheduleDays, scheduleLabel } from '../shared/utils/wedding-schedule'
import type { WeddingEvent } from '../shared/utils/wedding-types'

const event = (id: string, startsAt: string, extra: Partial<WeddingEvent> = {}): WeddingEvent => ({
  id,
  name: id,
  startsAt,
  endsAt: startsAt,
  venue: 'Elm Hall',
  address: '1 Elm St, Salem',
  isPublic: true,
  ...extra,
})
const site = (...events: WeddingEvent[]) => ({ events, timeZone: 'America/New_York' })
const drinks = event('drinks', '2027-06-11T19:00:00-04:00')
const ceremony = event('ceremony', '2027-06-12T17:30:00-04:00')
const dinner = event('dinner', '2027-06-12T18:00:00-04:00')

describe('scheduleDays', () => {
  it('names each day once, with its events in the order they start', () => {
    const days = scheduleDays(site(dinner, ceremony, drinks))
    expect(days.map((day) => [day.label, day.events.map((e) => e.id)])).toEqual([
      ['Friday, June 11, 2027', ['drinks']],
      ['Saturday, June 12, 2027', ['ceremony', 'dinner']],
    ])
  })

  it('goes by the day where the wedding is, whatever offset a time was written in', () => {
    const late = event('party', '2027-06-13T02:30:00Z')
    expect(scheduleDays(site(late, ceremony)).map((day) => day.date)).toEqual(['2027-06-12'])
  })

  it('leaves private events out', () => {
    expect(scheduleDays(site({ ...drinks, isPublic: false }, ceremony))).toHaveLength(1)
    expect(scheduleDays(site())).toEqual([])
  })
})

describe('scheduleLabel', () => {
  it('says "The weekend" only of public events on more than one day', () => {
    expect(scheduleLabel(site(ceremony, dinner))).toBe('The day')
    expect(scheduleLabel(site(drinks, ceremony))).toBe('The weekend')
    expect(scheduleLabel(site())).toBe('The day')
    // The label must not give a private event away.
    expect(scheduleLabel(site({ ...drinks, isPublic: false }, ceremony))).toBe('The day')
  })

  it('does not call a Tuesday and a Wednesday a weekend', () => {
    const tuesday = event('welcome', '2027-06-15T19:00:00-04:00')
    const wednesday = event('ceremony', '2027-06-16T17:30:00-04:00')
    expect(scheduleLabel(site(tuesday, wednesday))).toBe('The celebrations')
  })
})

describe('placeBesideVenue', () => {
  const venue = { name: 'The Elm Hall' }
  const at = (name: string, address = '1 Elm St, Salem') =>
    placeBesideVenue({ venue: name, address }, venue)

  it('says nothing of the venue already named above, and only the room of one of its rooms', () => {
    expect(at('Elm Hall')).toBeNull()
    expect(at('the elm hall')).toBeNull()
    expect(at('The Elm Hall, Garden Room')).toEqual({ text: 'Garden Room', elsewhere: false })
    expect(at('Elm Hall (Ballroom)')).toEqual({ text: 'Ballroom', elsewhere: false })
  })

  it('gives a place elsewhere on one line with its address', () => {
    expect(at('The Porch', '2 Oak St, Salem')).toEqual({
      text: 'The Porch, 2 Oak St, Salem',
      elsewhere: true,
    })
    expect(at('To be announced', '')).toEqual({ text: 'To be announced', elsewhere: true })
    expect(at('', '')).toBeNull()
  })
})
