import type { RouterConfig } from '@nuxt/schema'

import { schedulePage } from '../shared/utils/wedding'

const WEDDING_PREFIX = /^\/wedding(?=\/|$)/

// One Worker, two route tables. When a wedding resolved, only the pages under
// app/pages/wedding/ exist, mounted at the root of its hostname (/wedding/rsvp
// → /rsvp) or under its path on a shared host (→ /<slug>/rsvp); otherwise those
// pages do not exist at all. `routes` runs inside the router plugin on both
// server and client, so the request is readable here.
export default {
  routes: (scanned) => {
    const wedding = useWeddingOrNull()
    if (!wedding) return scanned.filter((r) => !WEDDING_PREFIX.test(r.path))
    const base = useWeddingBase()
    // The schedule is on /schedule or, with the `cover` layout, on /details. The other address
    // redirects, so a link shared before the couple changed their look still opens.
    const schedule = schedulePage(wedding).path
    const moved = schedule === '/details' ? '/schedule' : '/details'
    return scanned
      .filter((r) => WEDDING_PREFIX.test(r.path))
      // No guide in the config, no page: /guide is then answered like any other
      // wrong address, by app/pages/wedding/[...missing].vue.
      .filter((r) => r.path !== '/wedding/guide' || wedding.guide)
      .map((r) => {
        const path = r.path.replace(WEDDING_PREFIX, '')
        if (path !== moved) return { ...r, path: `${base}${path}` || '/' }
        return {
          path: `${base}${moved}`,
          redirect: ({ query, hash }) => ({ path: `${base}${schedule}`, query, hash }),
        }
      })
  },
} satisfies RouterConfig
