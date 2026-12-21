// The words of the `cover` layout's What, When and Where row, made from the wedding's facts so
// a couple types nothing for it. Public events only, like wedding-schedule.ts: a guest must not
// learn here that there is an event they are not at. DESIGN.md › Looks › Layout.

import { formatPlainDate } from './wedding'
import { HOME_ROW_SLOTS, homeRowPhoto, rowPage, type HomeRowSlot, type RowPage } from './wedding-photo-row'
import { scheduleDays, scheduleLabel } from './wedding-schedule'
import type { WeddingConfig, WeddingPhoto } from './wedding-types'

export interface HomeRowColumn {
  slot: HomeRowSlot
  /** "What", in the display face. */
  word: string
  /** The line in small capitals. */
  label: string
  /** The line beneath it. */
  line: string
  photo?: WeddingPhoto
}

/** More than this is a list to read, not a line to glance at. */
const MAX_EVENTS = 3
const MAX_LABEL = 40

/** Lowercase but for a word with capitals of its own ("BBQ"). */
const lowered = (name: string): string =>
  name.replace(/\p{L}[\p{L}\p{M}]*/gu, (word) =>
    word.slice(1) === word.slice(1).toLowerCase() ? word.toLowerCase() : word,
  )

/**
 * "Ceremony & brunch", "Ceremony, lunch & dancing". A name with an "&" of its own already ends the
 * list ("Ceremony, dinner & dancing"), so no second one is added.
 */
export function eventList(names: readonly string[]): string {
  const all = names.map((name, i) => (i ? lowered(name.trim()) : name.trim()))
  if (all.length < 2 || all.some((name) => /&|\band\b/i.test(name))) return all.join(', ')
  return `${all.slice(0, -1).join(', ')} & ${all.at(-1)}`
}

/** "June 11–13, 2027", "July 31 – August 1, 2027": the parts the two dates share are said once. */
export function formatDateRange(from: string, to: string): string {
  if (from === to) return formatPlainDate(from)
  const [start = '', startYear] = formatPlainDate(from).split(', ')
  const [end = '', endYear] = formatPlainDate(to).split(', ')
  if (startYear !== endYear) return `${start}, ${startYear} – ${end}, ${endYear}`
  const [month, day] = end.split(' ')
  return start.startsWith(`${month} `) ? `${start}–${day}, ${endYear}` : `${start} – ${end}, ${endYear}`
}

/** What is on and when: a day's events and its date, or "The weekend" and its first and last days. */
function when(wedding: Pick<WeddingConfig, 'date' | 'events' | 'timeZone'>): { label: string; line: string } {
  const days = scheduleDays(wedding)
  const [first] = days
  const last = days.at(-1)
  const label = scheduleLabel(wedding)
  if (!wedding.date) return { label, line: 'Date to come' }
  if (first && last && first !== last) return { label, line: formatDateRange(first.date, last.date) }
  const line = formatPlainDate(wedding.date)
  // A lone event on another day is not what happens on the date beneath.
  if (first?.date !== wedding.date || first.events.length > MAX_EVENTS) return { label, line }
  const list = eventList(first.events.map((event) => event.name))
  return { label: list.length > MAX_LABEL ? label : list, line }
}

/**
 * The three columns on the page the row is on, as soon as one has a picture. Empty without one, on
 * the other page, and in every other layout.
 */
export function homeRowColumns(wedding: WeddingConfig, page: RowPage): HomeRowColumn[] {
  if (rowPage(wedding) !== page) return []
  const words: Record<HomeRowSlot, Pick<HomeRowColumn, 'word' | 'label' | 'line'>> = {
    what: { word: 'What', label: 'The wedding of', line: wedding.title },
    when: { word: 'When', ...when(wedding) },
    where: { word: 'Where', label: wedding.venue.name, line: wedding.city },
  }
  return HOME_ROW_SLOTS.map((slot) => ({ slot, ...words[slot], photo: homeRowPhoto(wedding, slot) }))
}
