import { env } from 'cloudflare:test'
import { drizzle } from 'drizzle-orm/d1'
import * as h3 from 'nitro/h3'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import * as schema from '../server/db/schema'
import { rateLimit, rateLimitClient } from '../server/utils/rate-limit'

const db = drizzle(env.DB, { schema })
vi.mock('@nuxthub/db', async () => {
  const { env } = await import('cloudflare:test')
  const { drizzle } = await import('drizzle-orm/d1')
  return { db: drizzle(env.DB) }
})
for (const [name, value] of Object.entries(h3)) vi.stubGlobal(name, value)

const OPTS = { name: 'lookup', limit: 20, windowSeconds: 600 }
const handle = h3.toWebHandler(
  h3.createApp().use(
    h3.eventHandler(async (event) => {
      await rateLimit(event, OPTS)
      return 'ok'
    }),
  ),
)
const from = async (ip: string) =>
  (await handle(new Request('https://x.test/', { headers: { 'cf-connecting-ip': ip } }))).status

beforeEach(async () => {
  await db.delete(schema.rateLimits)
})
afterEach(() => vi.useRealTimers())

describe('rateLimit', () => {
  it('counts requests that arrive together', async () => {
    const statuses = await Promise.all(Array.from({ length: 50 }, () => from('192.0.2.1')))
    expect(statuses.filter((s) => s === 200)).toHaveLength(OPTS.limit)
    expect(statuses.filter((s) => s === 429)).toHaveLength(50 - OPTS.limit)
    expect(await from('192.0.2.2')).toBe(200)
  })

  it('gives one IPv6 network one budget', async () => {
    const statuses = await Promise.all(
      Array.from({ length: 25 }, (_, i) => from(`2001:db8:1:2::${i.toString(16)}`)),
    )
    expect(statuses.filter((s) => s === 200)).toHaveLength(OPTS.limit)
    expect(await from('2001:db8:1:3::1')).toBe(200)
  })

  it('starts again in the next window and clears the last one, storing no address', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-06-01T12:01:00Z') })
    for (let i = 0; i < OPTS.limit; i++) await from('192.0.2.1')
    expect(await from('192.0.2.1')).toBe(429)
    vi.setSystemTime(new Date('2026-06-01T12:10:01Z'))
    expect(await from('192.0.2.1')).toBe(200)
    const rows = await db.select().from(schema.rateLimits)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ count: 1, bucket: expect.stringMatching(/^[0-9a-f]{64}$/) })
  })
})

describe('rateLimitClient', () => {
  it.each([
    ['192.0.2.1', '192.0.2.1'],
    ['::ffff:192.0.2.1', '192.0.2.1'],
    ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2::/64'],
    ['2001:0DB8:0001:0002::1', '2001:db8:1:2::/64'],
    ['2001:db8::1', '2001:db8:0:0::/64'],
    ['::1', '0:0:0:0::/64'],
    ['unknown', 'unknown'],
  ])('%s counts as %s', (ip, client) => {
    expect(rateLimitClient(ip)).toBe(client)
  })
})
