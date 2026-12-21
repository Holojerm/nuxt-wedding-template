import { fileURLToPath } from 'node:url'

// Wedding websites, one per couple, each on its own hostname. Self-contained:
// it imports nothing from other layers, so README.md › Vendoring can copy it
// into another repo whole. Design: DESIGN.md here. Product: SPEC.md here.
export default defineNuxtConfig({
  $meta: { name: 'wedding' },
  css: [fileURLToPath(new URL('./app/assets/css/wedding.css', import.meta.url))],
  fonts: {
    families: [
      // The script's "&", drawn by the template's scripts/ampersand.py. Here rather than in an
      // `@font-face` of wedding.css, where Vite would inline so small a file and `font-src
      // 'self'` would refuse it.
      {
        name: 'Wedding Ampersand',
        src: new URL('./app/assets/fonts/ampersand.woff2', import.meta.url).href,
        weight: 400,
        style: 'normal',
        unicodeRange: ['U+26'],
        fallbacks: [],
      },
      // Only the first family of a `font-family` is loaded unasked, and that is the "&".
      { name: 'Pinyon Script', provider: 'google', weights: [400], styles: ['normal'], global: true },
    ],
  },
  runtimeConfig: {
    // Empty falls back to the host app's `resend` settings; with neither, the
    // engine sends no email and says so on /manage. README.md › Email.
    wedding: { emailApiKey: '', emailFrom: '' },
  },
})
