// `cloudflare:test`'s `env` is typed as `Cloudflare.Env` since @cloudflare/vitest-plugin 1.0.
import type { D1Migration } from '@cloudflare/vitest-plugin'

declare global {
  namespace Cloudflare {
    interface Env {
      DB: D1Database
      KV: KVNamespace
      /** Migrations read from server/db/migrations, applied by test/setup.ts. */
      TEST_MIGRATIONS: D1Migration[]
    }
  }
}
