// All product code is layers/wedding; this file only wires it to Cloudflare.
export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@nuxthub/core', '@nuxt/image'],
  css: ['~/assets/css/main.css'],

  hub: {
    db: 'sqlite',
    kv: true,
  },

  // `nuxt dev` runs on Nitro 3's Node runner, which has no Cloudflare
  // bindings: every KV read would throw `Invalid binding KV`. Dev keeps KV on disk.
  $development: {
    hub: { kv: { driver: 'fs-lite', base: '.data/kv' } },
  },

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' }],
    },
  },

  routeRules: {
    '/**': {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'X-Frame-Options': 'DENY',
        'Content-Security-Policy':
          "default-src 'self'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://cloudflareinsights.com; frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
      },
    },
  },

  // Photos ship as committed. On a custom domain with Image Transformations on
  // for its zone, switch the provider to 'cloudflare' and the edge will resize
  // and re-encode them per device (workers.dev can't).
  image: { provider: 'none' },

  hooks: {
    // NuxtHub adds `nodejs_compat` to the module-level Wrangler config, which
    // Nitro 3 concatenates with wrangler.toml's flags. The generated
    // .output/server/wrangler.json then names the flag twice and workerd
    // refuses to start ("Compatibility flag specified multiple times").
    // wrangler.toml already carries it, so drop the module's copy.
    'nitro:config'(config) {
      const wrangler = config.cloudflare?.wrangler
      if (wrangler?.compatibility_flags) {
        wrangler.compatibility_flags = wrangler.compatibility_flags.filter(
          (flag) => flag !== 'nodejs_compat',
        )
      }
    },
  },

  nitro: {
    preset: 'cloudflare_module',
    // Nitro 2's preset minified by default and Nitro 3's does not.
    minify: true,
    // Nitro 3 runs dev in Miniflare by default, which fails to load the bundle
    // (`node:process`); the Node runner is what Nitro 2's dev server was.
    devServer: { runner: 'node-worker' },
  },
  devtools: { enabled: false },
  compatibilityDate: '2025-09-01',
})
