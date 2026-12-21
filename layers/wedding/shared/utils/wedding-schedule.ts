// How the schedule reads: its days, its label and where each event is. Pure, like wedding.ts, so
// test/wedding-schedule.test.ts can call them directly. Public pages use these, so they look at
// public events only: a guest must not learn from a label that there is an event they are not at.

import { formatEventDay, localDate } from './wedding'
import { isAtVenue, placeParts } from './wedding-links'
import type { WeddingConfig, WeddingEvent } from './wedding-types'

export interface ScheduleDay {
  /** `YYYY-MM-DD` in the wedding's time zone. */
  date: string
  /** "Saturday, June 12, 2027". */
  label: string
  events: WeddingEvent[]
}

/** The public events in the order they start, under the day each starts on. */
export function scheduleDays(wedding: Pick<WeddingConfig, 'events' | 'timeZone'>): ScheduleDay[] {
  const days: ScheduleDay[] = []
  // Spread-and-sort rather than toSorted(): older guests' iPhones predate it.
  const events = [...wedding.events.filter((event) => event.isPublic)].sort(
    (a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt),
  )
  for (const event of events) {
    const date = localDate(wedding.timeZone, event.startsAt)
    const last = days.at(-1)
    if (last?.date === date) last.events.push(event)
    else {
      days.push({ date, label: formatEventDay(event.startsAt, wedding.timeZone), events: [event] })
    }
  }
  return days
}

/** The wall label over the schedule: "The weekend" only when the events make one. */
export function scheduleLabel(wedding: Pick<WeddingConfig, 'events' | 'timeZone'>): string {
  const days = scheduleDays(wedding)
  if (days.length < 2) return 'The day'
  const weekend = days.some(({ date }) => [0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay()))
  return weekend ? 'The weekend' : 'The celebrations'
}

/**
 * What to say of an event's place on a page that opens with the venue: nothing when it is the
 * venue, only the room when it is one of the venue's, and the place with its address elsewhere.
 */
export function placeBesideVenue(
  event: Pick<WeddingEvent, 'venue' | 'address'>,
  venue: Pick<WeddingConfig['venue'], 'name'>,
): { text: string; elsewhere: boolean } | null {
  if (!isAtVenue(event, venue)) {
    const text = [event.venue, event.address].map((part) => part.trim()).filter(Boolean).join(', ')
    return text ? { text, elsewhere: true } : null
  }
  const known = placeParts(venue.name).map(({ key }) => key)
  const room = placeParts(event.venue).filter(({ key }) => !known.includes(key))
  return room.length ? { text: room.map(({ text }) => text).join(', '), elsewhere: false } : null
}
