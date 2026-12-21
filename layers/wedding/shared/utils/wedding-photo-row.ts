// A picture in the `cover` layout's What, When and Where row (`WeddingPhoto.homeRow`), and the page
// that row is on (`WeddingConfig.rowPage`).
// Pure, and beside wedding-photo-tabs.ts, so a page, a test and a host that stores photos
// share one rule. The words of the row are in wedding-home-row.ts.
// DESIGN.md › Imagery › Row pictures.

import type { WeddingConfig, WeddingPhoto } from './wedding-types'

/** The places in the row, in the order they read. */
export const HOME_ROW_SLOTS = ['what', 'when', 'where'] as const

export type HomeRowSlot = (typeof HOME_ROW_SLOTS)[number]

/** The pages the row can be on. It is on one at a time, so this is one setting and not three marks. */
export const ROW_PAGES = ['home', 'details'] as const

export type RowPage = (typeof ROW_PAGES)[number]

type Photos = Pick<WeddingConfig, 'photos' | 'look'>

/** The picture in a slot, the first should a config name two. None in a layout without the row. */
export function homeRowPhoto(wedding: Photos, slot: HomeRowSlot): WeddingPhoto | undefined {
  if (wedding.look.layout !== 'cover') return undefined
  return wedding.photos.find((photo) => photo.homeRow === slot && !photo.guideOnly)
}

/** The page the row is on, or undefined where there is none: no picture in it, or another layout. */
export function rowPage(wedding: Photos & Pick<WeddingConfig, 'rowPage'>): RowPage | undefined {
  if (!HOME_ROW_SLOTS.some((slot) => homeRowPhoto(wedding, slot))) return undefined
  return wedding.rowPage ?? 'home'
}

/** Whether a photo stands in the row, and so is shown nowhere else. */
export const inHomeRow = (wedding: Photos, photo: WeddingPhoto): boolean =>
  photo.homeRow !== undefined && homeRowPhoto(wedding, photo.homeRow)?.src === photo.src

/**
 * The photos with one put in the row, where it opens no tab and leaves the reel. A slot holds one
 * picture, so the one that had it goes back to its usual place.
 */
export function withPhotoInHomeRow<T extends Pick<WeddingPhoto, 'src' | 'homeRow' | 'tab' | 'reel'>>(
  photos: readonly T[],
  src: string,
  slot: HomeRowSlot,
): T[] {
  return photos.map((photo) => {
    if (photo.src === src) {
      const { tab: _tab, reel: _reel, ...rest } = photo
      return { ...rest, homeRow: slot } as T
    }
    if (photo.homeRow !== slot) return photo
    const { homeRow: _left, ...rest } = photo
    return rest as T
  })
}

/** What is wrong with the slots a config's photos name, in words. Empty when nothing is. */
export function photoRowProblems(photos: readonly WeddingPhoto[]): string[] {
  const problems: string[] = []
  const taken = new Map<string, string>()
  for (const { src, homeRow, tab, guideOnly } of photos) {
    if (homeRow === undefined) continue
    const holder = taken.get(homeRow)
    if (!HOME_ROW_SLOTS.includes(homeRow)) {
      problems.push(`${src}: "${homeRow}" is not in the row. Use one of ${HOME_ROW_SLOTS.join(', ')}.`)
    } else if (guideOnly) {
      problems.push(`${src}: a \`guideOnly\` photo belongs to a place, so it cannot be in the row.`)
    } else if (tab !== undefined) {
      problems.push(`${src}: it opens "${tab}", so it cannot be in the row as well.`)
    } else if (holder) {
      problems.push(`${src}: ${holder} is already "${homeRow}", which has one picture.`)
    } else {
      taken.set(homeRow, src)
    }
  }
  return problems
}
