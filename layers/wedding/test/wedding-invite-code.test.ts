// Who learns a household's invite code, and how many times a client may guess
// one: the real guest routes on an h3 app, with mail and the limiter recorded.

import { env } from 'cloudflare:test'
import { drizzle } from 'drizzle-orm/d1'
import * as h3 from 'nitro/h3'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import * as schema from '../../../server/db/schema'
import * as weddingEmail from '../server/utils/wedding-email'
import * as weddingRequest from '../server/utils/wedding-request'
import * as weddingStore from '../server/utils/wedding-store'
import * as sharedWedding from '../shared/utils/wedding'
import type { InvitationView, WeddingConfig } from '../shared/utils/wedding-types'
import { mayatheo } from '../weddings/mayatheo'

const db = drizzle(env.DB, { schema })
const wedding: WeddingConfig = {
  ...mayatheo,
  rsvp: { ...mayatheo.rsvp, deadline: '2999-01-01', notifyEmails: ['couple@example.com'] },
}
const privateEvent = wedding.events.find((e) => !e.isPublic)!
const ADDRESS = {
  line1: '1 Elm St',
  line2: '',
  city: 'Springfield',
  region: '',
  postalCode: '',
  country: '',
}

interface SentMail {
  to: string[]
  subject: string
  html: string
  text: string
}
let sent: SentMail[] = []
let hits: Record<string, number> = {}
let handle: (request: Request) => Promise<Response>

const send = (path: string, body?: unknown) =>
  handle(
    new Request(`https://weddings.example.test${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  )

beforeAll(async () => {
  for (const mod of [h3, sharedWedding, weddingEmail, weddingRequest, weddingStore]) {
    for (const [name, value] of Object.entries(mod)) vi.stubGlobal(name, value)
  }
  vi.stubGlobal('db', db)
  vi.stubGlobal('rateLimit', async (_event: unknown, opts: { name: string; limit: number }) => {
    hits[opts.name] = (hits[opts.name] ?? 0) + 1
    if (hits[opts.name]! > opts.limit) throw h3.createError({ statusCode: 429 })
  })
  vi.stubGlobal('useRuntimeConfig', () => ({
    wedding: { emailApiKey: 'test', emailFrom: 'hello@example.com' },
  }))
  vi.stubGlobal('fetch', async (_url: string, init: { body: string }) => {
    sent.push(...(JSON.parse(init.body) as SentMail[]))
    return new Response('{}')
  })

  const [ics, lookup, rsvp, address, remind] = await Promise.all([
    import('../server/routes/wedding.ics.get'),
    import('../server/api/wedding/lookup.post'),
    import('../server/api/wedding/rsvp.post'),
    import('../server/api/wedding/address.post'),
    import('../server/api/wedding/manage/remind.post'),
  ])
  const app = h3.createApp()
  const router = h3.createRouter()
  router.get('/wedding.ics', ics.default)
  router.post('/api/wedding/lookup', lookup.default)
  router.post('/api/wedding/rsvp', rsvp.default)
  router.post('/api/wedding/address', address.default)
  router.post('/api/wedding/manage/remind', remind.default)
  app.use(
    h3.eventHandler((event) => {
      event.context.wedding = wedding
      event.context.weddingAdmin = true
    }),
  )
  app.use(router)
  handle = h3.toWebHandler(app)
})

beforeEach(async () => {
  sent = []
  hits = {}
  await db.delete(schema.weddingHouseholds)
})

async function household(line = 'The Lees | Sam Lee') {
  const { households, errors } = sharedWedding.parseGuestImport(
    line,
    wedding.events.map((e) => e.id),
  )
  expect(errors).toEqual([])
  await weddingStore.createHouseholds(db, wedding.slug, households)
  const [found] = await weddingStore.listHouseholds(db, wedding.slug)
  return found!
}

describe('looking up an invitation', () => {
  it('spends one budget through the lookup and the calendar together', async () => {
    const h = await household()
    for (let i = 0; i < 10; i++) {
      expect((await send('/api/wedding/lookup', { code: 'ZZZZZZ' })).status).toBe(200)
      const path = i % 2 ? '/wedding.ics?code=ZZZZZZ' : `/wedding.ics?h=${crypto.randomUUID()}`
      expect((await send(path)).status).toBe(200)
    }
    expect((await send('/api/wedding/lookup', { code: h.inviteCode })).status).toBe(429)
    expect((await send(`/wedding.ics?code=${h.inviteCode}`)).status).toBe(429)
    expect((await send(`/wedding.ics?h=${h.id}`)).status).toBe(429)
  })

  it('answers a calendar link that matches nothing with the headers of one that does', async () => {
    const h = await household(`The Lees | Sam Lee | | ${privateEvent.id}`)
    const hit = await send(`/wedding.ics?code=${h.inviteCode}`)
    expect(await hit.text()).toContain(privateEvent.name)
    for (const query of ['code=ZZZZZZ', `h=${crypto.randomUUID()}`, 'h=nonsense', `h=${h.id}`]) {
      const res = await send(`/wedding.ics?${query}`)
      expect(res.headers.get('cache-control'), query).toBe('private, no-store')
      expect([...res.headers], query).toEqual([...hit.headers])
    }
  })

  it('leaves the plain calendar link cacheable and uncounted', async () => {
    const res = await send('/wedding.ics')
    expect(res.headers.get('cache-control')).toBe('public, max-age=300')
    expect(await res.text()).not.toContain(privateEvent.name)
    expect(hits).toEqual({})
  })
})

describe('the invite code in mail', () => {
  const answer = async (email?: string) => {
    const res = await send('/api/wedding/lookup', { name: 'Sam Lee' })
    const { invitations } = (await res.json()) as { invitations: InvitationView[] }
    const { id, guests } = invitations[0]!.household
    sent = []
    const saved = await send('/api/wedding/rsvp', {
      householdId: id,
      email,
      guests: guests.map((g) => ({
        id: g.id,
        events: [{ eventId: 'reception', attending: false }],
      })),
    })
    expect(saved.status).toBe(200)
    expect(sent.map((m) => m.to[0])).toContain('couple@example.com')
    return { mails: JSON.stringify(sent), response: await saved.text() }
  }

  it('goes to the address the couple entered', async () => {
    const h = await household('The Lees | Sam Lee | sam@example.com')
    const { mails } = await answer('')
    expect(mails).toContain(`/rsvp?code=${h.inviteCode}`)
    expect(mails).toContain(`/wedding.ics?code=${h.inviteCode}`)
  })

  it('never goes to an address typed on the RSVP form, then or later', async () => {
    const h = await household()
    for (const email of ['typed@example.com', 'typed@example.com', '']) {
      const { mails, response } = await answer(email)
      expect(mails).toContain('typed@example.com')
      expect(mails).toContain('Not attending')
      expect(mails).toContain('https://weddings.example.test/rsvp')
      expect(mails).not.toContain(h.inviteCode)
      expect(response).not.toContain(h.inviteCode)
    }
  })

  it('does not follow a typed address that replaces the couple’s', async () => {
    const h = await household('The Lees | Sam Lee | sam@example.com')
    expect((await answer('typed@example.com')).mails).not.toContain(h.inviteCode)
    expect((await answer('')).mails).not.toContain(h.inviteCode)
  })

  it('stays out of confirmations and reminders to an address from the address form', async () => {
    const h = await household()
    const res = await send('/api/wedding/address', {
      householdId: h.id,
      address: ADDRESS,
      email: 'typed@example.com',
    })
    expect(res.status).toBe(200)
    expect((await send('/api/wedding/manage/remind', {})).status).toBe(200)
    expect(sent.map((m) => m.to)).toEqual([['typed@example.com']])
    expect(sent[0]!.html).toContain('/rsvp"')
    expect(JSON.stringify(sent)).not.toContain(h.inviteCode)
    expect((await answer('')).mails).not.toContain(h.inviteCode)
  })

  it('is in a reminder to the address the couple entered', async () => {
    const h = await household('The Lees | Sam Lee | sam@example.com')
    await send('/api/wedding/manage/remind', {})
    expect(sent[0]!.text).toContain(`/rsvp?code=${h.inviteCode}`)
  })
})
