import { db } from '@nuxthub/db'
import { lt, sql } from 'drizzle-orm'
import type { H3Event } from 'nitro/h3'

import { rateLimits } from '../db/schema'

/**
 * Who a request counts against: the IPv4 address, or the /64 an IPv6 address
 * is in, since one connection is handed at least that many addresses.
 */
export function rateLimitClient(ip: string): string {
  if (!ip.includes(':')) return ip
  // An IPv4 address written as IPv6, `::ffff:192.0.2.1`.
  if (ip.includes('.')) return ip.slice(ip.lastIndexOf(':') + 1)
  const [head = '', tail] = ip.split('::')
  const groups = head.split(':').filter(Boolean)
  if (tail !== undefined) {
    const after = tail.split(':').filter(Boolean)
    while (groups.length + after.length < 8) groups.push('0')
    groups.push(...after)
  }
  return `${groups
    .slice(0, 4)
    .map((g) => g.toLowerCase().replace(/^0+(?=.)/, ''))
    .join(':')}::/64`
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

// Fixed-window counter in D1, keyed by name and client. The count moves in one
// statement, so requests that arrive together are each counted. The key is
// hashed, so no address is stored, and each hit clears windows that are over.
export async function rateLimit(
  event: H3Event,
  opts: { name: string; limit: number; windowSeconds: number },
): Promise<void> {
  const ip = getRequestHeader(event, 'cf-connecting-ip') ?? getRequestIP(event) ?? 'unknown'
  const now = Date.now()
  const window = Math.floor(now / 1000 / opts.windowSeconds)
  let count: number
  try {
    const bucket = await sha256Hex(`${opts.name}:${rateLimitClient(ip)}:${window}`)
    const [, rows] = await db.batch([
      db.delete(rateLimits).where(lt(rateLimits.expiresAt, new Date(now))),
      db
        .insert(rateLimits)
        .values({ bucket, count: 1, expiresAt: new Date((window + 1) * opts.windowSeconds * 1000) })
        .onConflictDoUpdate({
          target: rateLimits.bucket,
          set: { count: sql`${rateLimits.count} + 1` },
        })
        .returning({ count: rateLimits.count }),
    ])
    count = rows[0]?.count ?? 1
  } catch {
    // A counter that can't be written must not take RSVPs down with it.
    console.warn(JSON.stringify({ kind: 'rate_limit_unavailable', name: opts.name }))
    return
  }
  if (count > opts.limit) throw createError({ statusCode: 429, message: 'Too many requests' })
}
