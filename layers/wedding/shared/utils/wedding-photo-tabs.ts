// A home page picture that opens one of the site's tabs instead (`WeddingPhoto.tab`).
// Pure, so a page, a test and a host that stores photos share one rule.
// DESIGN.md › Imagery › Tab pictures.

import { inHomeRow } from './wedding-photo-row'
import type { WeddingConfig, WeddingPhoto } from './wedding-types'

/**
 * The tabs a picture can open. `details` is the page that holds the schedule, whichever name the
 * layout gives it (`schedulePage()`), so a picture stays put when the couple change their layout.
 */
export const PHOTO_TABS = ['details', 'travel', 'nearby', 'registry', 'faq'] as const

export type PhotoTab = (typeof PHOTO_TABS)[number]

type Photos = Pick<WeddingConfig, 'photos' | 'guide' | 'look'>

/**
 * The picture that opens a tab. The first one given it, should a config name two; none on Nearby
 * when the wedding has no guide, as the page does not exist, and never one that stands in the
 * What, When and Where row.
 */
export function tabPhoto(wedding: Photos, tab: PhotoTab): WeddingPhoto | undefined {
  if (tab === 'nearby' && !wedding.guide) return undefined
  return wedding.photos.find(
    (photo) => photo.tab === tab && !photo.guideOnly && !inHomeRow(wedding, photo),
  )
}

/** Whether a photo opens a tab, and so is shown nowhere else. */
export const opensTab = (wedding: Photos, photo: WeddingPhoto): boolean =>
  photo.tab !== undefined && tabPhoto(wedding, photo.tab)?.src === photo.src

/**
 * The photos with one given a tab, or with `null` put back in its usual place, and out of the
 * What, When and Where row either way. A tab holds one picture, so the one that had it goes back to the home page.
 */
export function withPhotoTab<T extends Pick<WeddingPhoto, 'src' | 'tab' | 'homeRow'>>(
  photos: readonly T[],
  src: string,
  tab: PhotoTab | null,
): T[] {
  return photos.map((photo) => {
    if (photo.src === src) {
      const { tab: _tab, homeRow: _row, ...rest } = photo
      return (tab ? { ...rest, tab } : rest) as T
    }
    if (!tab || photo.tab !== tab) return photo
    const { tab: _left, ...home } = photo
    return home as T
  })
}

/** What is wrong with the tabs a config's photos name, in words. Empty when nothing is. */
export function photoTabProblems(photos: readonly WeddingPhoto[]): string[] {
  const problems: string[] = []
  const taken = new Map<string, string>()
  for (const { src, tab, guideOnly } of photos) {
    if (tab === undefined) continue
    const holder = taken.get(tab)
    if (!PHOTO_TABS.includes(tab)) {
      problems.push(`${src}: "${tab}" is not a tab. Use one of ${PHOTO_TABS.join(', ')}.`)
    } else if (guideOnly) {
      problems.push(`${src}: a \`guideOnly\` photo belongs to a place, so it cannot open a tab.`)
    } else if (holder) {
      problems.push(`${src}: ${holder} already opens "${tab}", and a tab has one picture.`)
    } else {
      taken.set(tab, src)
    }
  }
  return problems
}
