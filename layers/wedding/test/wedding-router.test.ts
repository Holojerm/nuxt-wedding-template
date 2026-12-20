// The route table a wedding gets: which of the pages under app/pages/wedding/
// exist, and where they are mounted.
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { RouteRecordRaw } from 'vue-router'

import routerOptions from '../app/router.options'
import { mayatheo } from '../weddings/mayatheo'
import type { WeddingConfig } from '../shared/utils/wedding-types'

const scanned = [
  '/',
  '/wedding',
  '/wedding/guide',
  '/wedding/rsvp',
  '/wedding/:missing(.*)*',
].map((path) => ({ path, component: {} })) as RouteRecordRaw[]

function paths(wedding: WeddingConfig | null, base = ''): string[] {
  vi.stubGlobal('useWeddingOrNull', () => wedding)
  vi.stubGlobal('useWeddingBase', () => base)
  return (routerOptions.routes(scanned) as RouteRecordRaw[]).map((r) => r.path)
}

afterEach(() => vi.unstubAllGlobals())

describe('the route table', () => {
  it('mounts every page at the root of a wedding host, with a catch-all', () => {
    expect(paths(mayatheo)).toEqual(['/', '/guide', '/rsvp', '/:missing(.*)*'])
  })

  it('keeps a mounted wedding, catch-all included, under its own path', () => {
    expect(paths(mayatheo, '/maya-theo')).toEqual([
      '/maya-theo',
      '/maya-theo/guide',
      '/maya-theo/rsvp',
      '/maya-theo/:missing(.*)*',
    ])
  })

  it('has no guide page without a guide', () => {
    expect(paths({ ...mayatheo, guide: undefined })).not.toContain('/guide')
  })

  it('leaves the host app its own pages and none of the wedding ones', () => {
    expect(paths(null)).toEqual(['/'])
  })
})
