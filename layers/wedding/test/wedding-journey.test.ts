import { describe, expect, it } from 'vitest'

import {
  journeyDrawings,
  journeyProblems,
  journeyState,
  journeyToWedding,
  stopFrame,
} from '../shared/utils/wedding-journey'
import { project } from '../shared/utils/wedding-map'
import type { WeddingJourney } from '../shared/utils/wedding-types'
import { mayatheo } from '../weddings/mayatheo'

const home = { name: 'Home', position: { lat: 40.5, lng: -80 } }
const away = { name: 'Away', position: { lat: 41.5, lng: -81.7 } }
const next = { name: 'Next', position: { lat: 40.44, lng: -79.95 } }
const journey: WeddingJourney = {
  stops: [
    { years: '2015', first: home },
    { years: '2016–2019', first: home, second: away },
    { years: '2019', first: next },
  ],
}
const near = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < 1e-9

describe('journeyProblems', () => {
  it('passes the sample', () => {
    expect(journeyProblems(mayatheo.journey!)).toEqual([])
  })
  it('names what is missing', () => {
    expect(
      journeyProblems({
        stops: [{ years: '', first: { name: 'X', position: { lat: 99, lng: 0 } }, lines: ['a', 'b', 'c', 'd'] }],
      }),
    ).toEqual([
      'A journey needs at least two stops.',
      'Stop 1 needs its years.',
      'Stop 1: "X" needs a position.',
      'Stop 1 has at most 3 lines.',
    ])
  })
})

describe('journeyState', () => {
  it('stands both at the first stop before the stops are reached', () => {
    const state = journeyState(journey, -3)
    expect(near(state.people[0].at, project(home.position))).toBe(true)
    expect(near(state.people[1].at, project(home.position))).toBe(true)
    expect(state.trails).toEqual([])
  })

  it('moves only the one who moved, along the way between the stops', () => {
    const state = journeyState(journey, 0.5)
    expect(near(state.people[0].at, project(home.position))).toBe(true)
    expect(state.people[0].walking).toBeNull()
    expect(state.people[1].walking).toBeCloseTo(0.5)
    expect(state.trails).toHaveLength(1)
  })

  it('sends each of them to the other once while they live apart', () => {
    // The first half of the stop: the second visits the first.
    const out = journeyState(journey, 1 - 0.3 + 0.6 * 0.25)
    expect(near(out.people[1].at, project(home.position))).toBe(true)
    // The second half: the first visits the second.
    const back = journeyState(journey, 1 - 0.3 + 0.6 * 0.75)
    expect(near(back.people[0].at, project(away.position))).toBe(true)
    expect(back.visits).toHaveLength(1)
  })

  it('ends at the last stop with every move drawn', () => {
    const state = journeyState(journey, 10)
    expect(state.reached).toBe(2)
    expect(state.trails.every((trail) => trail.share === 1)).toBe(true)
    // Only the last move (both of them, to the same place) is drawn strongly.
    expect(state.trails.map((trail) => trail.alpha)).toEqual([0.22, 1, 1])
    expect(state.camera).toEqual(stopFrame(journey.stops[2]!))
  })
})

describe('journeyToWedding', () => {
  it('ends at the venue on the day, in the site\'s own words', () => {
    const { journey: drawn, ending } = journeyToWedding({ ...mayatheo, journey }, 'June 12, 2027')
    expect(ending).toBe(true)
    expect(drawn.stops.at(-1)).toEqual({
      years: 'June 12, 2027',
      first: { name: mayatheo.venue.name, position: mayatheo.venue.position },
      lines: [mayatheo.city],
    })
  })
  it('adds nothing without the venue\'s position', () => {
    const venue = { ...mayatheo.venue, position: undefined }
    expect(journeyToWedding({ ...mayatheo, venue, journey }, '').journey).toBe(journey)
  })
})

describe('journeyDrawings', () => {
  it('draws the whole route, then closer where stops are near each other', () => {
    const drawings = journeyDrawings(mayatheo.journey!)
    expect(drawings.length).toBeGreaterThan(1)
    const [whole, ...close] = drawings
    for (const d of close) {
      expect(d.east - d.west).toBeLessThan(whole!.east - whole!.west)
    }
  })
})
