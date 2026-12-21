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
  '/wedding/schedule',
  '/wedding/details',
  '/wedding/:missing(.*)*',
].map((path) => ({ path, component: {} })) as RouteRecordRaw[]

const cover: WeddingConfig = { ...mayatheo, look: { ...mayatheo.look, layout: 'cover' } }

function table(wedding: WeddingConfig | null, base = ''): RouteRecordRaw[] {
  vi.stubGlobal('useWeddingOrNull', () => wedding)
  vi.stubGlobal('useWeddingBase', () => base)
  return routerOptions.routes(scanned) as RouteRecordRaw[]
}
const paths = (wedding: WeddingConfig | null, base = '') => table(wedding, base).map((r) => r.path)

/** Where one address redirects, or null when it is a page. */
function moved(wedding: WeddingConfig, base: string, path: string) {
  const route = table(wedding, base).find((r) => r.path === `${base}${path}`)!
  const at = { query: { look: 'proposed' }, hash: '#weekend' }
  return typeof route.redirect === 'function' ? route.redirect(at as never, at as never) : null
}

afterEach(() => vi.unstubAllGlobals())

describe('the route table', () => {
  it('mounts every page at the root of a wedding host, with a catch-all', () => {
    expect(paths(mayatheo)).toEqual([
      '/',
      '/guide',
      '/rsvp',
      '/schedule',
      '/details',
      '/:missing(.*)*',
    ])
  })

  it('keeps a mounted wedding, catch-all included, under its own path', () => {
    expect(paths(mayatheo, '/maya-theo')).toEqual([
      '/maya-theo',
      '/maya-theo/guide',
      '/maya-theo/rsvp',
      '/maya-theo/schedule',
      '/maya-theo/details',
      '/maya-theo/:missing(.*)*',
    ])
  })

  it('has no guide page without a guide', () => {
    expect(paths({ ...mayatheo, guide: undefined })).not.toContain('/guide')
  })

  it('sends a shared schedule link to Details with the cover layout, keeping what follows it', () => {
    const rest = { query: { look: 'proposed' }, hash: '#weekend' }
    expect(moved(cover, '', '/schedule')).toEqual({ path: '/details', ...rest })
    expect(moved(cover, '/maya-theo', '/schedule')).toEqual({ path: '/maya-theo/details', ...rest })
    expect(moved(cover, '/maya-theo', '/details')).toBeNull()
  })

  it('sends a Details link back to the schedule in every other layout', () => {
    expect(moved(mayatheo, '/maya-theo', '/details')).toMatchObject({ path: '/maya-theo/schedule' })
    expect(moved(mayatheo, '', '/schedule')).toBeNull()
  })

  it('leaves the host app its own pages and none of the wedding ones', () => {
    expect(paths(null)).toEqual(['/'])
  })
})
