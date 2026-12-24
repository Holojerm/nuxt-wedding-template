import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export * from '../../layers/wedding/server/db/schema'

/** One row per client, endpoint and window: server/utils/rate-limit.ts. */
export const rateLimits = sqliteTable(
  'rate_limits',
  {
    /** A hash of the endpoint, the client and the window. */
    bucket: text('bucket').primaryKey(),
    count: integer('count').notNull(),
    expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  },
  (t) => [index('rate_limits_expires_idx').on(t.expiresAt)],
)
